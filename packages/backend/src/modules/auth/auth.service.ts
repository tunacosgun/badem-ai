import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

export interface TokenPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly secret: string;
  private readonly tokenTtl: number;

  constructor(private readonly config: ConfigService) {
    this.secret = this.config.get<string>('JWT_SECRET', 'badem-dev-secret-change-in-production');
    this.tokenTtl = this.config.get<number>('JWT_TTL', 86400); // 24 hours
  }

  generateToken(userId: string, email: string): string {
    const header = this.base64UrlEncode(
      JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
    );

    const now = Math.floor(Date.now() / 1000);
    const payload = this.base64UrlEncode(
      JSON.stringify({
        userId,
        email,
        iat: now,
        exp: now + this.tokenTtl,
      }),
    );

    const signature = this.sign(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
  }

  validateToken(token: string): TokenPayload {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        throw new UnauthorizedException('Invalid token format');
      }

      const [header, payload, signature] = parts;

      const expectedSignature = this.sign(`${header}.${payload}`);
      if (signature !== expectedSignature) {
        throw new UnauthorizedException('Invalid token signature');
      }

      const decoded = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf-8'),
      ) as TokenPayload;

      const now = Math.floor(Date.now() / 1000);
      if (decoded.exp < now) {
        throw new UnauthorizedException('Token expired');
      }

      return decoded;
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Invalid token');
    }
  }

  private sign(data: string): string {
    return crypto
      .createHmac('sha256', this.secret)
      .update(data)
      .digest('base64url');
  }

  private base64UrlEncode(data: string): string {
    return Buffer.from(data).toString('base64url');
  }
}
