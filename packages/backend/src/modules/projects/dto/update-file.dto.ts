import { IsString, IsNotEmpty } from 'class-validator';

export class UpdateFileDto {
  @IsString()
  @IsNotEmpty()
  path: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}
