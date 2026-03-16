import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { PLANNER_SYSTEM_PROMPT } from '../ai.constants';
import { AgentContext } from './base-agent';

export interface TaskGraphTask {
  id: string;
  agent: string;
  title: string;
  description: string;
  dependencies: string[];
  priority: string;
  expectedFiles: string[];
}

export interface TaskGraph {
  projectName: string;
  description: string;
  techStack: Record<string, any>;
  tasks: TaskGraphTask[];
}

export class PlannerAgent {
  private readonly logger = new Logger(PlannerAgent.name);
  private readonly client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async plan(context: AgentContext): Promise<TaskGraph> {
    this.logger.log(`Planning project ${context.projectId}`);

    const userMessage = `Create a complete task graph for the following application:

**User Request:** ${context.prompt}

${context.techStack ? `**Preferred Tech Stack:** ${JSON.stringify(context.techStack)}` : 'Choose the best tech stack for this project.'}

Analyze the request carefully and break it down into concrete tasks that specialized agents can execute to generate a complete, working application.`;

    const response = await this.client.messages.create({
      model: '-sonnet-4-20250514',
      max_tokens: 4096,
      system: PLANNER_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const content = response.content
      .filter((block) => block.type === 'text')
      .map((block) => (block as Anthropic.TextBlock).text)
      .join('');

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Planner did not return valid JSON');
    }

    const taskGraph: TaskGraph = JSON.parse(jsonMatch[0]);
    this.logger.log(
      `Plan created: ${taskGraph.tasks.length} tasks for "${taskGraph.projectName}"`,
    );

    return taskGraph;
  }
}
