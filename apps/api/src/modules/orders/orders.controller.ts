import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { OrderRequestResultDto, OrderSummaryDto } from '@caprice/types';
import {
  type OrderRequestInput,
  orderRequestSchema,
  type VoidInput,
  voidSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public, RequirePermissions } from '../../common/decorators.js';
import { PUBLIC_FORM_LIMIT } from '../../common/public-intake.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { OrdersService } from './orders.service.js';

const uuid = new ParseUUIDPipe();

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

  /** `?scope=done` : historique (remises, annulées) ; sinon les commandes à traiter. */
  @Get('orders')
  @RequirePermissions('orders:read')
  list(@Query('scope') scope?: string): Promise<OrderSummaryDto[]> {
    return this.orders.list(scope === 'done' ? 'done' : 'open');
  }

  @Post('orders/:id/confirm')
  @HttpCode(200)
  @RequirePermissions('orders:update-status')
  confirm(@Param('id', uuid) id: string, @CurrentUser() user: AuthUser) {
    return this.orders.confirm(id, user);
  }

  @Post('orders/:id/ready')
  @HttpCode(200)
  @RequirePermissions('orders:update-status')
  ready(@Param('id', uuid) id: string, @CurrentUser() user: AuthUser) {
    return this.orders.ready(id, user);
  }

  @Post('orders/:id/complete')
  @HttpCode(200)
  @RequirePermissions('orders:update-status')
  complete(@Param('id', uuid) id: string, @CurrentUser() user: AuthUser) {
    return this.orders.complete(id, user);
  }

  @Post('orders/:id/cancel')
  @HttpCode(200)
  @RequirePermissions('orders:cancel')
  cancel(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(voidSchema)) body: VoidInput,
    @CurrentUser() user: AuthUser,
  ) {
    return this.orders.cancel(id, body.reason, user);
  }
}
