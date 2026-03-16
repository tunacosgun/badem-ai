import { IsString, IsNotEmpty, IsOptional, IsObject, MinLength } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  prompt: string;

  @IsObject()
  @IsOptional()
  techStack?: Record<string, any>;
}
