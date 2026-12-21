import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BrandStoriesService } from '../../modules/Admin-panel/brand-stories/brand-stories.service';
import { AppLogger } from '../../shared/logger/logger.service';

// Deletes brand stories that expired over 7 days ago. Queries already hide expired ones,
// this only keeps the table small
@Injectable()
export class BrandStoryCleanupProcessor {
  private readonly logger = new AppLogger();

  constructor(private readonly brandStoriesService: BrandStoriesService) {}

  @Cron(CronExpression.EVERY_DAY_AT_1AM)
  async handleStoryCleanup() {
    try {
      const count = await this.brandStoriesService.purgeExpired();
      if (count > 0) {
        this.logger.info('BrandStoryCleanupProcessor', `Purged ${count} long-expired brand story(ies)`);
      }
    } catch (error) {
      this.logger.error('BrandStoryCleanupProcessor', 'Failed to purge expired brand stories', error);
    }
  }
}
