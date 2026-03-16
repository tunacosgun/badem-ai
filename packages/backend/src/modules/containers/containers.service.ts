import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Docker from 'dockerode';
import * as path from 'path';

export interface ContainerInfo {
  containerId: string;
  port: number;
  status: string;
}

@Injectable()
export class ContainersService {
  private readonly logger = new Logger(ContainersService.name);
  private readonly docker: Docker;
  private readonly usedPorts = new Set<number>();
  private readonly portRangeStart: number;
  private readonly portRangeEnd: number;
  private readonly memoryLimit: number;
  private readonly cpuLimit: number;

  constructor(private readonly config: ConfigService) {
    this.docker = new Docker({
      socketPath: config.get<string>('DOCKER_SOCKET', '/var/run/docker.sock'),
    });
    this.portRangeStart = config.get<number>('PREVIEW_PORT_START', 5000);
    this.portRangeEnd = config.get<number>('PREVIEW_PORT_END', 5999);
    this.memoryLimit = config.get<number>('CONTAINER_MEMORY_LIMIT', 512 * 1024 * 1024); // 512MB
    this.cpuLimit = config.get<number>('CONTAINER_CPU_LIMIT', 1000000000); // 1 CPU
  }

  private allocatePort(): number {
    for (let port = this.portRangeStart; port <= this.portRangeEnd; port++) {
      if (!this.usedPorts.has(port)) {
        this.usedPorts.add(port);
        return port;
      }
    }
    throw new Error('No available ports in the configured range');
  }

  private releasePort(port: number): void {
    this.usedPorts.delete(port);
  }

  async createContainer(
    projectId: string,
    projectPath: string,
  ): Promise<ContainerInfo> {
    this.logger.log(`Creating container for project ${projectId}`);

    const imageName = `badem-project-${projectId}`;
    const port = this.allocatePort();

    try {
      // Build Docker image
      const buildStream = await this.docker.buildImage(
        {
          context: projectPath,
          src: ['.'],
        },
        { t: imageName },
      );

      await new Promise<void>((resolve, reject) => {
        this.docker.modem.followProgress(
          buildStream,
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          },
          (event: any) => {
            if (event.stream) {
              this.logger.debug(event.stream.trim());
            }
          },
        );
      });

      // Create and start container
      const container = await this.docker.createContainer({
        Image: imageName,
        name: `badem-${projectId}`,
        ExposedPorts: { '3000/tcp': {} },
        HostConfig: {
          PortBindings: {
            '3000/tcp': [{ HostPort: String(port) }],
          },
          Memory: this.memoryLimit,
          NanoCpus: this.cpuLimit,
          RestartPolicy: { Name: 'unless-stopped' },
        },
        Env: [`PORT=3000`, `NODE_ENV=production`],
        Labels: {
          'badem.project.id': projectId,
          'badem.managed': 'true',
        },
      });

      await container.start();

      this.logger.log(
        `Container ${container.id} started for project ${projectId} on port ${port}`,
      );

      return {
        containerId: container.id,
        port,
        status: 'running',
      };
    } catch (error) {
      this.releasePort(port);
      this.logger.error(`Failed to create container for project ${projectId}: ${error}`);
      throw error;
    }
  }

  async stopContainer(containerId: string): Promise<void> {
    this.logger.log(`Stopping container ${containerId}`);
    const container = this.docker.getContainer(containerId);
    await container.stop();
  }

  async removeContainer(containerId: string): Promise<void> {
    this.logger.log(`Removing container ${containerId}`);
    const container = this.docker.getContainer(containerId);

    try {
      const info = await container.inspect();
      const portBindings = info.HostConfig?.PortBindings?.['3000/tcp'];
      if (portBindings && portBindings[0]) {
        const port = parseInt(portBindings[0].HostPort, 10);
        this.releasePort(port);
      }
    } catch {
      // Container may already be removed
    }

    try {
      await container.stop();
    } catch {
      // May already be stopped
    }

    await container.remove({ force: true });
  }

  async getContainerLogs(containerId: string): Promise<string> {
    const container = this.docker.getContainer(containerId);
    const logs = await container.logs({
      stdout: true,
      stderr: true,
      tail: 200,
      timestamps: true,
    });
    return logs.toString('utf-8');
  }

  async getContainerStatus(containerId: string): Promise<string> {
    try {
      const container = this.docker.getContainer(containerId);
      const info = await container.inspect();
      return info.State?.Status || 'unknown';
    } catch {
      return 'not_found';
    }
  }
}
