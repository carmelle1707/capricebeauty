import { Module } from '@nestjs/common';
import { OverviewService } from './overview.service.js';
import { ReportsController } from './reports.controller.js';
import { TodayService } from './today.service.js';

@Module({
  controllers: [ReportsController],
  providers: [TodayService, OverviewService],
})
export class ReportsModule {}
