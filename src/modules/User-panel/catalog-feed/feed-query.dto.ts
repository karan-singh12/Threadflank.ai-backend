import { IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';

// Send cursor (the previous page's meta.nextCursor) to walk the feed.
// page still works for older clients but only for the first pages
export class FeedQueryDto extends PaginationQueryDto {
  @IsOptional() @IsString() brandId?: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @IsString() @MaxLength(80) q?: string;
  @IsOptional() @IsString() @MaxLength(300) cursor?: string;
}
