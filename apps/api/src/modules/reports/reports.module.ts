import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller.js';
import { TodayService } from './today.service.js';

@Module({
  controllers: [ReportsController],
  providers: [TodayService],
})
export class ReportsModule {}
