import { Process, Processor } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { AiService } from './ai.service';
import { ProjectsService } from '../projects/projects.service';

@Processor('ai-generation')
export class AiProcessor {
  private readonly logger = new Logger(AiProcessor.name);

  constructor(
    private readonly aiService: AiService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Process('generate')
  async handleGenerate(job: Job<{ projectId: string }>) {
    const { projectId } = job.data;
    this.logger.log(`Processing generation job for project ${projectId} (includes clarification phase)`);

    try {
      const project = await this.projectsService.getProject(projectId);
      // generateProject now internally handles clarification before code generation
      await this.aiService.generateProject(project);
      this.logger.log(`Generation job completed for project ${projectId}`);
    } catch (error) {
      this.logger.error(
        `Generation job failed for project ${projectId}: ${error}`,
      );
      throw error;
    }
  }
}
