import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

interface PendingResponse {
  resolve: (message: string) => void;
  reject: (reason?: any) => void;
}

@WebSocketGateway({ namespace: '/projects', cors: { origin: '*' } })
export class ProjectsGateway {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ProjectsGateway.name);
  private readonly pendingResponses = new Map<string, PendingResponse>();

  @SubscribeMessage('subscribe')
  handleSubscribe(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = `project:${data.projectId}`;
    client.join(room);
    this.logger.log(`Client ${client.id} joined room ${room}`);
    return { event: 'subscribed', data: { projectId: data.projectId } };
  }

  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const room = `project:${data.projectId}`;
    client.leave(room);
    this.logger.log(`Client ${client.id} left room ${room}`);
    return { event: 'unsubscribed', data: { projectId: data.projectId } };
  }

  @SubscribeMessage('message')
  handleMessage(
    @MessageBody() data: { projectId: string; message: string },
    @ConnectedSocket() client: Socket,
  ) {
    this.logger.log(`Received message for project ${data.projectId}: ${data.message}`);
    this.resolveUserMessage(data.projectId, data.message);
    return { event: 'messageReceived', data: { projectId: data.projectId } };
  }

  emitProgress(projectId: string, progress: { step: string; message: string; percentage: number }) {
    this.server.to(`project:${projectId}`).emit('progress', {
      projectId,
      ...progress,
      timestamp: new Date().toISOString(),
    });
  }

  emitStatusChange(projectId: string, status: string) {
    this.server.to(`project:${projectId}`).emit('statusChange', {
      projectId,
      status,
      timestamp: new Date().toISOString(),
    });
  }

  emitFileGenerated(projectId: string, file: { path: string; content: string }) {
    this.server.to(`project:${projectId}`).emit('fileGenerated', {
      projectId,
      file,
      timestamp: new Date().toISOString(),
    });
  }

  emitError(projectId: string, error: string) {
    this.server.to(`project:${projectId}`).emit('error', {
      projectId,
      error,
      timestamp: new Date().toISOString(),
    });
  }

  emitQuestion(projectId: string, question: string) {
    this.server.to(`project:${projectId}`).emit('question', {
      projectId,
      question,
      timestamp: new Date().toISOString(),
    });
  }

  emitAgentMessage(projectId: string, message: string) {
    this.server.to(`project:${projectId}`).emit('agentMessage', {
      projectId,
      message,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Wait for a user message for the given project.
   * Returns a Promise that resolves when the user sends a message.
   */
  waitForUserMessage(projectId: string, timeoutMs = 300000): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingResponses.delete(projectId);
        reject(new Error(`Timeout waiting for user message on project ${projectId}`));
      }, timeoutMs);

      this.pendingResponses.set(projectId, {
        resolve: (message: string) => {
          clearTimeout(timer);
          resolve(message);
        },
        reject: (reason?: any) => {
          clearTimeout(timer);
          reject(reason);
        },
      });
    });
  }

  /**
   * Resolve a pending user message promise (called when user sends a message).
   */
  resolveUserMessage(projectId: string, message: string) {
    const pending = this.pendingResponses.get(projectId);
    if (pending) {
      this.pendingResponses.delete(projectId);
      pending.resolve(message);
    } else {
      this.logger.warn(`No pending response for project ${projectId}`);
    }
  }

  /**
   * Check if there is a pending response for the given project.
   */
  hasPendingResponse(projectId: string): boolean {
    return this.pendingResponses.has(projectId);
  }
}
