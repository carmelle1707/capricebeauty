import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { OrderRequestResultDto, OrderSummaryDto } from '@caprice/types';
import { type OrderRequestInput, orderRequestSchema } from '@caprice/validation';
import { Public, RequirePermissions } from '../../common/decorators.js';
import { PUBLIC_FORM_LIMIT } from '../../common/public-intake.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { OrdersService } from './orders.service.js';

@Controller()
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('public/orders')
  @Public()
  @HttpCode(201)
  @Throttle(PUBLIC_FORM_LIMIT)
  create(
    @Body(new ZodValidationPipe(orderRequestSchema)) body: OrderRequestInput,
  ): Promise<OrderRequestResultDto> {
    return this.orders.create(body);
  }

  @Get('orders')
  @RequirePermissions('orders:read')
  listPending(): Promise<OrderSummaryDto[]> {
    return this.orders.listPending();
  }
}
