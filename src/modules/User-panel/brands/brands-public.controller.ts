import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BrandsService } from '../../Admin-panel/brands/brands.service';
import { BrandFilterDto } from '../../Admin-panel/brands/dto/brand-filter.dto';
import { OptionalAuthGuard } from '../../../common/guards/optional-auth.guard';
import { MESSAGES } from '../../../common/constants/messages.constant';

// Brand strip on the Discover feed, works with or without login
@ApiTags('Brands (App)')
@ApiBearerAuth()
@Controller('brands')
@UseGuards(OptionalAuthGuard)
export class BrandsPublicController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOperation({ summary: 'List active partner brands' })
  async findAll(@Query() filter: BrandFilterDto) {
    const result = await this.brandsService.findAllPublic(filter);
    return { message: MESSAGES.brands.listFetched, data: result.brands, meta: result.meta };
  }
}
