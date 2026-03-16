import {
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { Project, ProjectStatus } from './project.entity';
import { ProjectFile } from './project-file.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateFileDto } from './dto/update-file.dto';
import { ProjectsGateway } from './projects.gateway';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  private readonly projectsRoot: string;

  constructor(
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(ProjectFile)
    private readonly fileRepo: Repository<ProjectFile>,
    @InjectQueue('ai-generation')
    private readonly aiQueue: Queue,
    private readonly config: ConfigService,
    private readonly gateway: ProjectsGateway,
  ) {
    this.projectsRoot = this.config.get<string>(
      'PROJECTS_ROOT',
      path.resolve(process.cwd(), '../../workspace/projects'),
    );
  }

  async createProject(dto: CreateProjectDto): Promise<Project> {
    const project = this.projectRepo.create({
      name: dto.name,
      prompt: dto.prompt,
      techStack: dto.techStack || {},
      status: ProjectStatus.PENDING,
      contextData: {},
    });

    const saved = await this.projectRepo.save(project);

    const projectDir = path.join(this.projectsRoot, saved.id);
    await fs.promises.mkdir(projectDir, { recursive: true });

    this.logger.log(`Created project ${saved.id} at ${projectDir}`);

    await this.aiQueue.add(
      'generate',
      { projectId: saved.id },
      {
        delay: 3000, // Wait 3s for frontend to connect WebSocket
        attempts: 2,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: true,
      },
    );

    this.gateway.emitStatusChange(saved.id, ProjectStatus.PENDING);

    return saved;
  }

  async getProject(id: string): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id },
      relations: ['files'],
    });
    if (!project) {
      throw new NotFoundException(`Project ${id} not found`);
    }
    return project;
  }

  async listProjects(): Promise<Project[]> {
    return this.projectRepo.find({
      order: { createdAt: 'DESC' },
    });
  }

  async updateProject(id: string, data: Partial<Project>): Promise<Project> {
    const project = await this.getProject(id);
    Object.assign(project, data);
    return this.projectRepo.save(project);
  }

  async deleteProject(id: string): Promise<void> {
    const project = await this.getProject(id);

    const projectDir = path.join(this.projectsRoot, project.id);
    try {
      await fs.promises.rm(projectDir, { recursive: true, force: true });
    } catch (err) {
      this.logger.warn(`Failed to remove project dir: ${err}`);
    }

    await this.projectRepo.remove(project);
    this.logger.log(`Deleted project ${id}`);
  }

  async getProjectFiles(projectId: string): Promise<ProjectFile[]> {
    await this.getProject(projectId);
    return this.fileRepo.find({
      where: { projectId },
      order: { path: 'ASC' },
    });
  }

  async updateFile(projectId: string, dto: UpdateFileDto): Promise<ProjectFile> {
    await this.getProject(projectId);

    const projectDir = path.join(this.projectsRoot, projectId);
    const filePath = path.join(projectDir, dto.path);

    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
    await fs.promises.writeFile(filePath, dto.content, 'utf-8');

    let file = await this.fileRepo.findOne({
      where: { projectId, path: dto.path },
    });

    if (file) {
      file.content = dto.content;
    } else {
      file = this.fileRepo.create({
        projectId,
        path: dto.path,
        content: dto.content,
      });
    }

    return this.fileRepo.save(file);
  }

  async saveGeneratedFile(
    projectId: string,
    filePath: string,
    content: string,
  ): Promise<ProjectFile> {
    const projectDir = path.join(this.projectsRoot, projectId);
    const absolutePath = path.join(projectDir, filePath);

    await fs.promises.mkdir(path.dirname(absolutePath), { recursive: true });
    await fs.promises.writeFile(absolutePath, content, 'utf-8');

    const file = this.fileRepo.create({
      projectId,
      path: filePath,
      content,
    });

    const saved = await this.fileRepo.save(file);
    this.gateway.emitFileGenerated(projectId, { path: filePath, content });
    return saved;
  }

  getProjectDir(projectId: string): string {
    return path.join(this.projectsRoot, projectId);
  }
}
