import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export const databaseConfigFactory = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  host: config.get<string>('DB_HOST', 'localhost'),
  port: config.get<number>('DB_PORT', 5432),
  username: config.get<string>('DB_USER', 'badem'),
  password: config.get<string>('DB_PASSWORD', 'badem'),
  database: config.get<string>('DB_NAME', 'badem'),
  autoLoadEntities: true,
  synchronize: false,
  logging: config.get<string>('NODE_ENV') === 'development',
  migrations: ['dist/migrations/*.js'],
  migrationsTableName: 'migrations',
});
