import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { MediaFeedService } from './media-feed.service';

export class MediaFeedQueryDto {
  @IsOptional() @IsString() @MaxLength(40) before?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(40) limit?: number;
  @IsOptional() @IsString() @MaxLength(40) brandId?: string;
}

@ApiTags('Feed (App)')
@Controller('feed')
export class MediaFeedController {
  constructor(private readonly media: MediaFeedService) {}

  @Get('media')
  @ApiOperation({ summary: "Brands' finished AI reels, motion clips and model shoots, newest first" })
  async list(@Query() q: MediaFeedQueryDto) {
    return { message: 'Feed media fetched', data: await this.media.list(q) };
  }
}
