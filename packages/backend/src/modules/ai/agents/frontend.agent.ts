import { FRONTEND_SYSTEM_PROMPT } from '../ai.constants';
import { BaseAgent } from './base-agent';

export class FrontendAgent extends BaseAgent {
  protected readonly systemPrompt = FRONTEND_SYSTEM_PROMPT;
  protected readonly agentName = 'frontend';
}
