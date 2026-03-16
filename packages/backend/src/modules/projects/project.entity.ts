import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ProjectFile } from './project-file.entity';

export enum ProjectStatus {
  PENDING = 'pending',
  PLANNING = 'planning',
  GENERATING = 'generating',
  BUILDING = 'building',
  RUNNING = 'running',
  ERROR = 'error',
  COMPLETED = 'completed',
}

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  prompt: string;

  @Column({ type: 'enum', enum: ProjectStatus, default: ProjectStatus.PENDING })
  status: ProjectStatus;

  @Column({ type: 'jsonb', nullable: true })
  techStack: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  architecture: string;

  @Column({ type: 'jsonb', nullable: true })
  contextData: Record<string, any>;

  @Column({ type: 'varchar', nullable: true })
  containerId: string;

  @Column({ type: 'int', nullable: true })
  previewPort: number;

  @OneToMany(() => ProjectFile, (file) => file.project, { cascade: true })
  files: ProjectFile[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
