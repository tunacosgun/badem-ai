import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';

export interface PreviewInfo {
  projectId: string;
  port: number;
  url: string;
  status: string;
}

@Injectable()
export class PreviewService {
  private readonly logger = new Logger(PreviewService.name);
  private readonly redisClient: RedisClientType;
  private readonly hostUrl: string;
  private isConnected = false;

  constructor(private readonly config: ConfigService) {
    this.hostUrl = this.config.get<string>('PREVIEW_HOST_URL', 'http://localhost');

    this.redisClient = createClient({
      url: `redis://${config.get('REDIS_HOST', 'localhost')}:${config.get('REDIS_PORT', 6379)}`,
      password: config.get('REDIS_PASSWORD', '') || undefined,
    });

    this.redisClient.on('error', (err) => {
      this.logger.error(`Redis error: ${err}`);
    });

    this.connect();
  }

  private async connect() {
    try {
      await this.redisClient.connect();
      this.isConnected = true;
      this.logger.log('Connected to Redis for preview management');
    } catch (err) {
      this.logger.error(`Failed to connect to Redis: ${err}`);
    }
  }

  private async ensureConnected() {
    if (!this.isConnected) {
      await this.connect();
    }
  }

  async registerPreview(projectId: string, port: number): Promise<PreviewInfo> {
    await this.ensureConnected();

    const info: PreviewInfo = {
      projectId,
      port,
      url: `${this.hostUrl}:${port}`,
      status: 'active',
    };

    await this.redisClient.set(
      `preview:${projectId}`,
      JSON.stringify(info),
      { EX: 86400 }, // 24h TTL
    );

    this.logger.log(`Registered preview for project ${projectId} on port ${port}`);
    return info;
  }

  async getPreviewUrl(projectId: string): Promise<PreviewInfo> {
    await this.ensureConnected();

    const data = await this.redisClient.get(`preview:${projectId}`);
    if (!data) {
      throw new NotFoundException(`No preview found for project ${projectId}`);
    }

    return JSON.parse(data) as PreviewInfo;
  }

  async removePreview(projectId: string): Promise<void> {
    await this.ensureConnected();
    await this.redisClient.del(`preview:${projectId}`);
    this.logger.log(`Removed preview for project ${projectId}`);
  }
}
