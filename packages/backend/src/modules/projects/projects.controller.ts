import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Put,
  Param,
  Body,
  ParseUUIDPipe,
  Logger,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ContainersService } from '../containers/containers.service';
import { PreviewService } from '../preview/preview.service';
import { ProjectsGateway } from './projects.gateway';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateFileDto } from './dto/update-file.dto';
import { ProjectStatus } from './project.entity';

@Controller('projects')
export class ProjectsController {
  private readonly logger = new Logger(ProjectsController.name);

  constructor(
    private readonly projectsService: ProjectsService,
    private readonly containersService: ContainersService,
    private readonly previewService: PreviewService,
    private readonly gateway: ProjectsGateway,
  ) {}

  @Post()
  create(@Body() dto: CreateProjectDto) {
    return this.projectsService.createProject(dto);
  }

  @Get()
  list() {
    return this.projectsService.listProjects();
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.getProject(id);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() data: Partial<CreateProjectDto>) {
    return this.projectsService.updateProject(id, data as any);
  }

  @Delete(':id')
  delete(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.deleteProject(id);
  }

  @Get(':id/files')
  getFiles(@Param('id', ParseUUIDPipe) id: string) {
    return this.projectsService.getProjectFiles(id);
  }

  @Put(':id/files')
  updateFile(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateFileDto) {
    return this.projectsService.updateFile(id, dto);
  }

  @Post(':id/message')
  sendMessage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { message: string },
  ) {
    this.logger.log(`Received message for project ${id}: ${body.message}`);
    this.gateway.resolveUserMessage(id, body.message);
    return { success: true };
  }

  @Post(':id/start')
  async startContainer(@Param('id', ParseUUIDPipe) id: string) {
    const project = await this.projectsService.getProject(id);
    const projectDir = this.projectsService.getProjectDir(id);

    this.logger.log(`Starting container for project ${id} at ${projectDir}`);

    // If container already running, stop and remove it first
    if (project.containerId) {
      try {
        await this.containersService.removeContainer(project.containerId);
      } catch {
        // ignore if already removed
      }
    }

    const containerInfo = await this.containersService.createContainer(id, projectDir);

    await this.projectsService.updateProject(id, {
      containerId: containerInfo.containerId,
      previewPort: containerInfo.port,
      status: ProjectStatus.RUNNING,
    });

    const previewInfo = await this.previewService.registerPreview(id, containerInfo.port);

    return { previewUrl: previewInfo.url };
  }

  @Post(':id/stop')
  async stopContainer(@Param('id', ParseUUIDPipe) id: string) {
    const project = await this.projectsService.getProject(id);

    if (project.containerId) {
      await this.containersService.removeContainer(project.containerId);
      await this.previewService.removePreview(id);
      await this.projectsService.updateProject(id, {
        containerId: null as any,
        previewPort: null as any,
        status: ProjectStatus.COMPLETED,
      });
    }

    return { success: true };
  }
}
