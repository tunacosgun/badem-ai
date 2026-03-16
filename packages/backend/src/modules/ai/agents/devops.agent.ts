import { DEVOPS_SYSTEM_PROMPT } from '../ai.constants';
import { BaseAgent } from './base-agent';

export class DevOpsAgent extends BaseAgent {
  protected readonly systemPrompt = DEVOPS_SYSTEM_PROMPT;
  protected readonly agentName = 'devops';
}
