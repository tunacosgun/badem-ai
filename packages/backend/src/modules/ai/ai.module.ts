import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { AiService } from './ai.service';
import { AiProcessor } from './ai.processor';
import { ProjectsModule } from '../projects/projects.module';

@Module({
  imports: [
    ProjectsModule,
    BullModule.registerQueue({ name: 'ai-generation' }),
  ],
  providers: [AiService, AiProcessor],
  exports: [AiService],
})
export class AiModule {}
