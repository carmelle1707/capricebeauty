import { Module } from '@nestjs/common';
import { BookingRequestsController } from './booking-requests.controller.js';
import { BookingRequestsService } from './booking-requests.service.js';

@Module({
  controllers: [BookingRequestsController],
  providers: [BookingRequestsService],
})
export class BookingRequestsModule {}
