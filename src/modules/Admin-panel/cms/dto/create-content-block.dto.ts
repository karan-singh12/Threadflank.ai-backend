import { IsDefined, IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { ContentBlockType } from '@prisma/client';

export class CreateContentBlockDto {
  @IsString()
  @Matches(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, { message: 'key must be lowercase, alphanumeric, hyphen/underscore-separated' })
  key: string;

  @IsEnum(ContentBlockType)
  type: ContentBlockType;

  @IsOptional()
  @IsString()
  title?: string;

  // Shape depends on type (rich blocks, FAQ, legal text)
  @IsDefined()
  body: unknown;
}
