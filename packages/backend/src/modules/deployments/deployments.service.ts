import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Deployment, DeploymentTarget, DeploymentStatus } from './deployment.entity';
import { Project } from '../projects/project.entity';
import { ContainersService } from '../containers/containers.service';
import { PreviewService } from '../preview/preview.service';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class DeploymentsService {
  private readonly logger = new Logger(DeploymentsService.name);

  constructor(
    @InjectRepository(Deployment)
    private readonly deploymentRepo: Repository<Deployment>,
    private readonly containersService: ContainersService,
    private readonly previewService: PreviewService,
    private readonly projectsService: ProjectsService,
    private readonly config: ConfigService,
  ) {}

  async deployToDocker(project: Project): Promise<Deployment> {
    const deployment = this.deploymentRepo.create({
      projectId: project.id,
      target: DeploymentTarget.DOCKER,
      status: DeploymentStatus.BUILDING,
    });
    await this.deploymentRepo.save(deployment);

    try {
      const projectDir = this.projectsService.getProjectDir(project.id);

      deployment.status = DeploymentStatus.DEPLOYING;
      deployment.logs = 'Building Docker image...\n';
      await this.deploymentRepo.save(deployment);

      const containerInfo = await this.containersService.createContainer(
        project.id,
        projectDir,
      );

      await this.projectsService.updateProject(project.id, {
        containerId: containerInfo.containerId,
        previewPort: containerInfo.port,
      });

      const previewInfo = await this.previewService.registerPreview(
        project.id,
        containerInfo.port,
      );

      deployment.status = DeploymentStatus.DEPLOYED;
      deployment.url = previewInfo.url;
      deployment.logs += `Container started: ${containerInfo.containerId}\nPreview: ${previewInfo.url}\n`;
      await this.deploymentRepo.save(deployment);

      this.logger.log(`Docker deployment complete for project ${project.id}: ${previewInfo.url}`);
      return deployment;
    } catch (error) {
      deployment.status = DeploymentStatus.FAILED;
      deployment.logs += `Error: ${error instanceof Error ? error.message : String(error)}\n`;
      await this.deploymentRepo.save(deployment);
      throw error;
    }
  }

  async deployToVercel(
    project: Project,
    vercelConfig: { token: string; teamId?: string },
  ): Promise<Deployment> {
    const deployment = this.deploymentRepo.create({
      projectId: project.id,
      target: DeploymentTarget.VERCEL,
      status: DeploymentStatus.BUILDING,
    });
    await this.deploymentRepo.save(deployment);

    try {
      const projectDir = this.projectsService.getProjectDir(project.id);

      deployment.status = DeploymentStatus.DEPLOYING;
      deployment.logs = 'Deploying to Vercel...\n';
      await this.deploymentRepo.save(deployment);

      // Create Vercel deployment via API
      const headers: Record<string, string> = {
        Authorization: `Bearer ${vercelConfig.token}`,
        'Content-Type': 'application/json',
      };

      const files = await this.projectsService.getProjectFiles(project.id);

      const vercelFiles = files.map((f) => ({
        file: f.path,
        data: Buffer.from(f.content).toString('base64'),
        encoding: 'base64',
      }));

      const body: Record<string, any> = {
        name: project.name.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        files: vercelFiles,
        projectSettings: {
          framework: null,
        },
      };

      if (vercelConfig.teamId) {
        body.teamId = vercelConfig.teamId;
      }

      const response = await fetch('https://api.vercel.com/v13/deployments', {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`Vercel API error: ${response.status} ${errorData}`);
      }

      const result = await response.json() as any;

      deployment.status = DeploymentStatus.DEPLOYED;
      deployment.url = `https://${result.url}`;
      deployment.logs += `Deployed to Vercel: ${deployment.url}\nDeployment ID: ${result.id}\n`;
      await this.deploymentRepo.save(deployment);

      this.logger.log(`Vercel deployment complete for project ${project.id}: ${deployment.url}`);
      return deployment;
    } catch (error) {
      deployment.status = DeploymentStatus.FAILED;
      deployment.logs += `Error: ${error instanceof Error ? error.message : String(error)}\n`;
      await this.deploymentRepo.save(deployment);
      throw error;
    }
  }
}
