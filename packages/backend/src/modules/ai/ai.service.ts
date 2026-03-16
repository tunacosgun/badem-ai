import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectsService } from '../projects/projects.service';
import { ProjectsGateway } from '../projects/projects.gateway';
import { Project, ProjectStatus } from '../projects/project.entity';
import { PlannerAgent, TaskGraph, TaskGraphTask } from './agents/planner.agent';
import { ArchitectAgent } from './agents/architect.agent';
import { BackendAgent } from './agents/backend.agent';
import { FrontendAgent } from './agents/frontend.agent';
import { DevOpsAgent } from './agents/devops.agent';
import { DebugAgent } from './agents/debug.agent';
import { BaseAgent, AgentContext, AgentTask, GeneratedFile } from './agents/base-agent';
import { generateMockProject } from './mock-generator';

const REQUIREMENTS_ANALYST_SYSTEM_PROMPT = `You are a senior requirements analyst for Badem AI, an AI application builder. Your job is to analyze the user's application request and ask clarifying questions to ensure the best possible result.

You MUST respond in Turkish.

Analyze the user's prompt and generate 3-5 important clarifying questions. Format your response as a JSON object:
{
  "understanding": "Brief summary of what you understood from the request",
  "questions": [
    {
      "id": "q1",
      "question": "The question text in Turkish",
      "options": ["Option 1", "Option 2", "Option 3"],
      "type": "single_choice" | "free_text"
    }
  ]
}

Focus on:
- Programming language / framework preferences
- Key features that need clarification
- Database choice
- Authentication requirements
- Admin panel needs
- UI/UX design preferences
- Any integrations needed
- Target audience

Ask questions that will significantly impact the architecture and implementation.`;

const REQUIREMENTS_DOCUMENT_SYSTEM_PROMPT = `You are a senior requirements analyst for Badem AI. Based on the user's original prompt and their answers to clarifying questions, create a comprehensive requirements document.

You MUST respond in Turkish.

Create a detailed requirements document in the following JSON format:
{
  "summary": "Project summary",
  "techStack": {
    "language": "...",
    "framework": "...",
    "database": "...",
    "styling": "..."
  },
  "features": ["feature1", "feature2"],
  "requirements": "Detailed requirements text",
  "architecture": "High-level architecture notes"
}`;

interface ClarificationQuestions {
  understanding: string;
  questions: Array<{
    id: string;
    question: string;
    options?: string[];
    type: 'single_choice' | 'free_text';
  }>;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly useMock: boolean;
  private readonly planner: PlannerAgent;
  private readonly agents: Record<string, BaseAgent>;
  private readonly debugAgent: DebugAgent;

  constructor(
    private readonly config: ConfigService,
    private readonly projectsService: ProjectsService,
    private readonly gateway: ProjectsGateway,
  ) {
    this.apiKey = this.config.get<string>('ANTHROPIC_API_KEY', '');
    this.useMock = !this.apiKey || this.apiKey === 'sk-ant-xxx' || this.apiKey.length < 20;

    if (this.useMock) {
      this.logger.warn('No valid ANTHROPIC_API_KEY found — using mock generation mode');
    }

    this.planner = new PlannerAgent(this.apiKey);
    this.agents = {
      architect: new ArchitectAgent(this.apiKey),
      backend: new BackendAgent(this.apiKey),
      frontend: new FrontendAgent(this.apiKey),
      devops: new DevOpsAgent(this.apiKey),
    };
    this.debugAgent = new DebugAgent(this.apiKey);
  }

  async generateProject(project: Project): Promise<void> {
    const projectId = project.id;
    this.logger.log(`Starting generation for project ${projectId} (mock=${this.useMock})`);

    try {
      // Phase 0: Clarification
      await this.clarifyRequirements(project);

      // Re-fetch project to get updated contextData
      project = await this.projectsService.getProject(projectId);

      if (this.useMock) {
        await this.generateMockProject(project);
        return;
      }

      // Real AI generation
      await this.generateWithAI(project);
    } catch (error) {
      this.logger.error(`Project ${projectId} generation failed: ${error}`);
      await this.projectsService.updateProject(projectId, {
        status: ProjectStatus.ERROR,
        contextData: {
          ...project.contextData,
          error: error instanceof Error ? error.message : String(error),
        },
      });
      this.gateway.emitStatusChange(projectId, ProjectStatus.ERROR);
      this.gateway.emitError(
        projectId,
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  }

  private async clarifyRequirements(project: Project): Promise<void> {
    const projectId = project.id;
    this.logger.log(`Starting clarification phase for project ${projectId}`);

    this.gateway.emitAgentMessage(projectId, 'Projenizi analiz ediyorum, size birkaç soru sormam gerekiyor...');
    await this.sleep(500);

    let clarification: ClarificationQuestions;

    if (this.useMock) {
      clarification = this.generateMockQuestions(project.prompt);
    } else {
      clarification = await this.getClarificationFromAI(project.prompt);
    }

    // Emit understanding
    this.gateway.emitAgentMessage(projectId, `Anlayisim: ${clarification.understanding}`);
    await this.sleep(300);

    // Collect answers
    const answers: Record<string, string> = {};

    for (const q of clarification.questions) {
      // Format the question with options if available
      let questionText = q.question;
      if (q.options && q.options.length > 0) {
        questionText += '\n\nSecenekler:\n' + q.options.map((o, i) => `${i + 1}. ${o}`).join('\n');
      }

      this.gateway.emitQuestion(projectId, questionText);

      // Wait for user response
      this.logger.log(`Waiting for user response to question ${q.id} on project ${projectId}`);
      const userResponse = await this.gateway.waitForUserMessage(projectId);
      this.logger.log(`Received response for ${q.id}: ${userResponse}`);

      answers[q.id] = userResponse;
    }

    // Build requirements document
    this.gateway.emitAgentMessage(projectId, 'Cevaplarini aldim, gereksinim dokumani olusturuyorum...');
    await this.sleep(300);

    let requirements: Record<string, any>;

    if (this.useMock) {
      requirements = this.buildMockRequirements(project.prompt, answers);
    } else {
      requirements = await this.buildRequirementsFromAI(project.prompt, clarification, answers);
    }

    // Store requirements in contextData
    await this.projectsService.updateProject(projectId, {
      contextData: {
        ...project.contextData,
        clarification: {
          questions: clarification,
          answers,
        },
        requirements,
      },
    });

    this.gateway.emitAgentMessage(projectId, 'Gereksinimler belirlendi, kod uretimi basliyor...');
    await this.sleep(300);
  }

  private generateMockQuestions(prompt: string): ClarificationQuestions {
    return {
      understanding: `Kullanici "${prompt.substring(0, 100)}" iceren bir uygulama istiyor.`,
      questions: [
        {
          id: 'q1',
          question: 'Hangi programlama dili ve framework kullanilmasini tercih edersiniz?',
          options: ['React + Node.js', 'Next.js', 'Vue + Express', 'Angular + NestJS'],
          type: 'single_choice',
        },
        {
          id: 'q2',
          question: 'Veritabani tercihiniz nedir?',
          options: ['PostgreSQL', 'MongoDB', 'MySQL', 'SQLite'],
          type: 'single_choice',
        },
        {
          id: 'q3',
          question: 'Kullanici kimlik dogrulama (authentication) gerekli mi? Hangi yontemleri tercih edersiniz?',
          options: ['Email/Sifre', 'Google OAuth', 'Her ikisi', 'Gerekli degil'],
          type: 'single_choice',
        },
        {
          id: 'q4',
          question: 'Admin paneli gerekli mi?',
          options: ['Evet, tam kapsamli', 'Evet, basit', 'Hayir'],
          type: 'single_choice',
        },
        {
          id: 'q5',
          question: 'Tasarim ve UI/UX konusunda ozel bir tercihiniz veya beklentiniz var mi?',
          type: 'free_text',
        },
      ],
    };
  }

  private async getClarificationFromAI(prompt: string): Promise<ClarificationQuestions> {
    const Anthropic = (await import('@anthropic-ai/sdk')).default;
    const client = new Anthropic({ apiKey: this.apiKey });

    const response = await client.messages.create({
      model: '-sonnet-4-20250514',
      max_tokens: 2048,
      system: REQUIREMENTS_ANALYST_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Kullanicinin istegi: ${prompt}`,
        },
      ],
    });

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block: any) => block.text)
      .join('');

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse clarification questions from AI response');
    }

    return JSON.parse(jsonMatch[0]) as ClarificationQuestions;
  }

  private buildMockRequirements(
    prompt: string,
    answers: Record<string, string>,
  ): Record<string, any> {
    return {
      summary: `"${prompt}" projesi icin gereksinimler`,
      techStack: {
        language: 'TypeScript',
        framework: answers['q1'] || 'React + Node.js',
        database: answers['q2'] || 'PostgreSQL',
        styling: 'Tailwind CSS',
      },
      features: [
        'Kullanici yonetimi',
        'Ana sayfa',
        'Veri listeleme ve filtreleme',
        'Responsive tasarim',
      ],
      requirements: `Kullanicinin cevaplarina gore belirlenen gereksinimler. Framework: ${answers['q1'] || 'React'}. Veritabani: ${answers['q2'] || 'PostgreSQL'}. Auth: ${answers['q3'] || 'Email/Sifre'}. Admin panel: ${answers['q4'] || 'Evet'}. Tasarim: ${answers['q5'] || 'Modern ve temiz'}`,
      architecture: 'Monolitik full-stack uygulama, REST API ile frontend-backend ayrimi',
    };
  }

  private async buildRequirementsFromAI(
    prompt: string,
    clarification: ClarificationQuestions,
    answers: Record<string, string>,
  ): Promise<Record<string, any>> {
    const Anthropic = (await import('@anthropic-ai/sdk')).default;
    const client = new Anthropic({ apiKey: this.apiKey });

    const qaText = clarification.questions
      .map((q) => `Soru: ${q.question}\nCevap: ${answers[q.id] || 'Belirtilmedi'}`)
      .join('\n\n');

    const response = await client.messages.create({
      model: '-sonnet-4-20250514',
      max_tokens: 4096,
      system: REQUIREMENTS_DOCUMENT_SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `Orijinal istek: ${prompt}\n\nSoru-Cevaplar:\n${qaText}`,
        },
      ],
    });

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block: any) => block.text)
      .join('');

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Failed to parse requirements document from AI response');
    }

    return JSON.parse(jsonMatch[0]);
  }

  private async generateMockProject(project: Project): Promise<void> {
    const projectId = project.id;

    // Phase 1: Planning
    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.PLANNING,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.PLANNING);
    this.gateway.emitProgress(projectId, {
      step: 'planning',
      message: 'Analyzing requirements...',
      percentage: 10,
    });

    await this.sleep(500);

    // Phase 2: Generating
    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.GENERATING,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.GENERATING);

    const files = generateMockProject(project.prompt);
    const agents = ['architect', 'backend', 'frontend', 'devops'];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const agentIdx = Math.min(Math.floor((i / files.length) * agents.length), agents.length - 1);

      this.gateway.emitProgress(projectId, {
        step: agents[agentIdx],
        message: `Generating ${file.path}...`,
        percentage: Math.round(20 + (i / files.length) * 70),
      });

      await this.projectsService.saveGeneratedFile(projectId, file.path, file.content);
      await this.sleep(200);
    }

    // Phase 3: Complete
    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.COMPLETED,
      architecture: files.find(f => f.path === 'architecture.md')?.content || '',
    });

    this.gateway.emitProgress(projectId, {
      step: 'complete',
      message: 'Project generation complete!',
      percentage: 100,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.COMPLETED);

    this.logger.log(`Mock project ${projectId} generation complete: ${files.length} files`);
  }

  private async generateWithAI(project: Project): Promise<void> {
    const projectId = project.id;

    // Phase 1: Planning
    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.PLANNING,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.PLANNING);
    this.gateway.emitProgress(projectId, {
      step: 'planning',
      message: 'Analyzing your requirements and creating a task plan...',
      percentage: 5,
    });

    const context: AgentContext = {
      projectId,
      prompt: project.prompt,
      techStack: project.techStack || {},
    };

    // Include requirements in the prompt if available
    if (project.contextData?.requirements) {
      context.prompt = `${project.prompt}\n\nDetailed Requirements:\n${JSON.stringify(project.contextData.requirements, null, 2)}`;
    }

    const taskGraph = await this.planner.plan(context);

    await this.projectsService.updateProject(projectId, {
      techStack: taskGraph.techStack,
      contextData: { ...project.contextData, taskGraph },
    });

    // Phase 2: Execute tasks
    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.GENERATING,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.GENERATING);

    const completedTasks = new Set<string>();
    const allGeneratedFiles: GeneratedFile[] = [];
    const totalTasks = taskGraph.tasks.length;
    let completedCount = 0;

    while (completedTasks.size < totalTasks) {
      const readyTasks = taskGraph.tasks.filter(
        (t) =>
          !completedTasks.has(t.id) &&
          t.dependencies.every((dep) => completedTasks.has(dep)),
      );

      if (readyTasks.length === 0) {
        throw new Error('Circular dependency detected in task graph');
      }

      const results = await Promise.all(
        readyTasks.map(async (task) => {
          const agent = this.agents[task.agent];
          if (!agent) {
            this.logger.warn(`Unknown agent type: ${task.agent}, skipping task ${task.id}`);
            return { taskId: task.id, files: [] as GeneratedFile[] };
          }

          this.gateway.emitProgress(projectId, {
            step: task.agent,
            message: `Working on: ${task.title}`,
            percentage: Math.round(10 + (completedCount / totalTasks) * 80),
          });

          const taskContext: AgentContext = {
            ...context,
            architecture: project.architecture || undefined,
            existingFiles: allGeneratedFiles.map((f) => ({
              path: f.path,
              content: f.content,
            })),
          };

          const agentTask: AgentTask = {
            id: task.id,
            agent: task.agent,
            title: task.title,
            description: task.description,
            dependencies: task.dependencies,
            priority: task.priority,
            expectedFiles: task.expectedFiles,
          };

          const result = await agent.execute(taskContext, agentTask);
          return { taskId: task.id, files: result.files };
        }),
      );

      for (const result of results) {
        for (const file of result.files) {
          await this.projectsService.saveGeneratedFile(projectId, file.path, file.content);
          allGeneratedFiles.push(file);
        }
        completedTasks.add(result.taskId);
        completedCount++;
      }

      for (const result of results) {
        const architectureFile = result.files.find(
          (f) => f.path === 'architecture.md',
        );
        if (architectureFile) {
          await this.projectsService.updateProject(projectId, {
            architecture: architectureFile.content,
          });
          context.architecture = architectureFile.content;
        }
      }
    }

    // Phase 3: Complete
    this.gateway.emitProgress(projectId, {
      step: 'complete',
      message: 'Project generation complete!',
      percentage: 100,
    });

    await this.projectsService.updateProject(projectId, {
      status: ProjectStatus.COMPLETED,
    });
    this.gateway.emitStatusChange(projectId, ProjectStatus.COMPLETED);

    this.logger.log(
      `Project ${projectId} generation complete: ${allGeneratedFiles.length} files`,
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async debugProject(
    project: Project,
    errorLogs: string,
  ): Promise<{ diagnosis: string; fixedFiles: string[] }> {
    const files = await this.projectsService.getProjectFiles(project.id);

    const context: AgentContext = {
      projectId: project.id,
      prompt: project.prompt,
      techStack: project.techStack || {},
      architecture: project.architecture || undefined,
      existingFiles: files.map((f) => ({ path: f.path, content: f.content })),
      errorLogs,
    };

    const result = await this.debugAgent.diagnose(context);

    const fixedFiles: string[] = [];
    for (const fix of result.fixes) {
      await this.projectsService.saveGeneratedFile(project.id, fix.path, fix.content);
      fixedFiles.push(fix.path);
    }

    return { diagnosis: result.diagnosis, fixedFiles };
  }
}
