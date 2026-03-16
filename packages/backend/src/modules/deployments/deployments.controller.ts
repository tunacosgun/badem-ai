import {
  Controller,
  Post,
  Param,
  Body,
  ParseUUIDPipe,
} from '@nestjs/common';
import { DeploymentsService } from './deployments.service';
import { ProjectsService } from '../projects/projects.service';
import { IsString, IsOptional, IsEnum } from 'class-validator';

export class DeployDto {
  @IsEnum(['docker', 'vercel'])
  target: 'docker' | 'vercel';

  @IsString()
  @IsOptional()
  vercelToken?: string;

  @IsString()
  @IsOptional()
  vercelTeamId?: string;
}

@Controller('projects')
export class DeploymentsController {
  constructor(
    private readonly deploymentsService: DeploymentsService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Post(':id/deploy')
  async deploy(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeployDto,
  ) {
    const project = await this.projectsService.getProject(id);

    if (dto.target === 'vercel') {
      if (!dto.vercelToken) {
        throw new Error('Vercel token is required for Vercel deployments');
      }
      return this.deploymentsService.deployToVercel(project, {
        token: dto.vercelToken,
        teamId: dto.vercelTeamId,
      });
    }

    return this.deploymentsService.deployToDocker(project);
  }
}
