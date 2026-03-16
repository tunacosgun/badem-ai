import { ARCHITECT_SYSTEM_PROMPT } from '../ai.constants';
import { BaseAgent } from './base-agent';

export class ArchitectAgent extends BaseAgent {
  protected readonly systemPrompt = ARCHITECT_SYSTEM_PROMPT;
  protected readonly agentName = 'architect';
}
