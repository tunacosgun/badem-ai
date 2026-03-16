import { Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';

export interface AgentTask {
  id: string;
  agent: string;
  title: string;
  description: string;
  dependencies: string[];
  priority: string;
  expectedFiles: string[];
}

export interface AgentContext {
  projectId: string;
  prompt: string;
  techStack: Record<string, any>;
  architecture?: string;
  existingFiles?: Array<{ path: string; content: string }>;
  errorLogs?: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface AgentResult {
  files: GeneratedFile[];
  metadata?: Record<string, any>;
}

export abstract class BaseAgent {
  protected readonly logger: Logger;
  protected readonly client: Anthropic;
  protected abstract readonly systemPrompt: string;
  protected abstract readonly agentName: string;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
    this.logger = new Logger(this.constructor.name);
  }

  async execute(context: AgentContext, task: AgentTask): Promise<AgentResult> {
    this.logger.log(`Executing task "${task.title}" for project ${context.projectId}`);

    const userMessage = this.buildUserMessage(context, task);

    try {
      const response = await this.client.messages.create({
        model: '-sonnet-4-20250514',
        max_tokens: 8192,
        system: this.systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      });

      const content = response.content
        .filter((block) => block.type === 'text')
        .map((block) => (block as Anthropic.TextBlock).text)
        .join('');

      const result = this.parseResponse(content);
      this.logger.log(
        `Task "${task.title}" completed, generated ${result.files.length} files`,
      );
      return result;
    } catch (error) {
      this.logger.error(`Task "${task.title}" failed: ${error}`);
      throw error;
    }
  }

  protected buildUserMessage(context: AgentContext, task: AgentTask): string {
    let message = `## Project Details\n`;
    message += `**User Prompt:** ${context.prompt}\n\n`;
    message += `**Tech Stack:** ${JSON.stringify(context.techStack, null, 2)}\n\n`;

    if (context.architecture) {
      message += `## Architecture Context\n${context.architecture}\n\n`;
    }

    if (context.existingFiles && context.existingFiles.length > 0) {
      message += `## Existing Files\n`;
      for (const file of context.existingFiles) {
        message += `### ${file.path}\n\`\`\`\n${file.content}\n\`\`\`\n\n`;
      }
    }

    if (context.errorLogs) {
      message += `## Error Logs\n\`\`\`\n${context.errorLogs}\n\`\`\`\n\n`;
    }

    message += `## Task\n`;
    message += `**Title:** ${task.title}\n`;
    message += `**Description:** ${task.description}\n`;
    message += `**Expected Files:** ${task.expectedFiles.join(', ')}\n`;

    return message;
  }

  protected parseResponse(content: string): AgentResult {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`Failed to parse agent response: no JSON found`);
    }

    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (!parsed.files || !Array.isArray(parsed.files)) {
        throw new Error('Response missing "files" array');
      }
      return {
        files: parsed.files.map((f: any) => ({
          path: f.path,
          content: f.content,
        })),
        metadata: parsed.metadata,
      };
    } catch (err) {
      throw new Error(`Failed to parse agent response JSON: ${err}`);
    }
  }
}
