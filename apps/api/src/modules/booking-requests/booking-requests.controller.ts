import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { BookingRequestDto, BookingRequestResultDto } from '@caprice/types';
import { type BookingRequestInput, bookingRequestSchema } from '@caprice/validation';
import { Public, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { BookingRequestsService } from './booking-requests.service.js';

/** Demandes publiques : 5 envois par quart d'heure et par adresse IP (réglable). */
const PUBLIC_LIMIT = {
  default: { limit: () => Number(process.env.PUBLIC_FORM_RATE_LIMIT ?? 5), ttl: 15 * 60_000 },
};

@Controller()
export class BookingRequestsController {
  constructor(private readonly bookings: BookingRequestsService) {}

  @Post('public/booking-requests')
  @Public()
  @HttpCode(201)
  @Throttle(PUBLIC_LIMIT)
  create(
    @Body(new ZodValidationPipe(bookingRequestSchema)) body: BookingRequestInput,
  ): Promise<BookingRequestResultDto> {
    return this.bookings.create(body);
  }

  @Get('booking-requests')
  @RequirePermissions('appointments:read')
  listPending(): Promise<BookingRequestDto[]> {
    return this.bookings.listPending();
  }
}
