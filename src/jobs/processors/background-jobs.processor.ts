import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Job } from "bullmq";
import { Injectable, OnApplicationShutdown } from "@nestjs/common";
import { AppLogger } from "../../shared/logger/logger.service";

@Processor("background-jobs")
@Injectable()
export class BackgroundJobsProcessor extends WorkerHost implements OnApplicationShutdown {
  private readonly logger = new AppLogger();

  async onApplicationShutdown() {
    // WorkerHost does not close its BullMQ worker on shutdown, so drain active jobs explicitly
    const worker = (this as any)._worker;
    if (worker) {
      await worker.close();
      this.logger.info("BackgroundJobsProcessor", "BullMQ worker closed");
    }
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.info(
      "BackgroundJobsProcessor",
      `Start processing job '${job.name}' [ID: ${job.id}]`
    );

    try {
      switch (job.name) {
        case "test-job":
          return await this.handleTestJob(job.data);

        default:
          this.logger.warn(
            "BackgroundJobsProcessor",
            `Unknown job name: '${job.name}'`
          );
          throw new Error(`Job type '${job.name}' is not supported.`);
      }
    } catch (error) {
      this.logger.error(
        "BackgroundJobsProcessor",
        `Error processing job '${job.name}' [ID: ${job.id}]:`,
        error
      );
      throw error;
    }
  }

  // Used to check that the queue and workers are running
  private async handleTestJob(data: any): Promise<{ success: boolean; data: any }> {
    this.logger.info(
      "BackgroundJobsProcessor",
      `Executing test job with data: ${JSON.stringify(data)}`
    );
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { success: true, data };
  }
}
