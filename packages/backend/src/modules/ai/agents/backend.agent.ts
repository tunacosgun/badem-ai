import { BACKEND_SYSTEM_PROMPT } from '../ai.constants';
import { BaseAgent } from './base-agent';

export class BackendAgent extends BaseAgent {
  protected readonly systemPrompt = BACKEND_SYSTEM_PROMPT;
  protected readonly agentName = 'backend';
}
