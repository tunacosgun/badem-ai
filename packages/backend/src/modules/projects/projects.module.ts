import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bull';
import { Project } from './project.entity';
import { ProjectFile } from './project-file.entity';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';
import { ProjectsGateway } from './projects.gateway';
import { ContainersModule } from '../containers/containers.module';
import { PreviewModule } from '../preview/preview.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, ProjectFile]),
    BullModule.registerQueue({ name: 'ai-generation' }),
    ContainersModule,
    PreviewModule,
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectsGateway],
  exports: [ProjectsService, ProjectsGateway],
})
export class ProjectsModule {}
