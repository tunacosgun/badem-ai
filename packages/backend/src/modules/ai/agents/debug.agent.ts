import { DEBUG_SYSTEM_PROMPT } from '../ai.constants';
import { BaseAgent, AgentContext, AgentTask, AgentResult } from './base-agent';
import Anthropic from '@anthropic-ai/sdk';

export interface DebugResult {
  diagnosis: string;
  fixes: Array<{ path: string; content: string; explanation: string }>;
  additionalNotes: string;
}

export class DebugAgent extends BaseAgent {
  protected readonly systemPrompt = DEBUG_SYSTEM_PROMPT;
  protected readonly agentName = 'debug';

  async diagnose(context: AgentContext): Promise<DebugResult> {
    this.logger.log(`Diagnosing errors for project ${context.projectId}`);

    let userMessage = `## Project Details\n**Prompt:** ${context.prompt}\n\n`;

    if (context.existingFiles) {
      userMessage += `## Relevant Source Files\n`;
      for (const file of context.existingFiles) {
        userMessage += `### ${file.path}\n\`\`\`\n${file.content}\n\`\`\`\n\n`;
      }
    }

    userMessage += `## Error Logs\n\`\`\`\n${context.errorLogs}\n\`\`\`\n`;
    userMessage += `\nAnalyze the errors and provide fixes.`;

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

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Debug agent did not return valid JSON');
    }

    return JSON.parse(jsonMatch[0]) as DebugResult;
  }
}
