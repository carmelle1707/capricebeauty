import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import {
  type CashDayDto,
  hasPermission,
  type PaymentDto,
  type PaymentMethodDto,
  type SaleDto,
} from '@caprice/types';
import {
  type CloseCashDayInput,
  closeCashDaySchema,
  type CreatePaymentInput,
  createPaymentSchema,
  type CreateSaleInput,
  createSaleSchema,
  type OrderPaymentInput,
  orderPaymentSchema,
  type PaymentMethodInput,
  paymentMethodSchema,
  type RefundInput,
  refundSchema,
  type VoidInput,
  voidSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CashService } from './cash.service.js';

const uuid = new ParseUUIDPipe();

@Controller()
export class CashController {
  constructor(private readonly cash: CashService) {}

  /** Moyens de paiement (actifs et inactifs) : la caisse ne propose que les actifs. */
  @Get('payment-methods')
  @RequirePermissions('payments:create')
  methods(): Promise<PaymentMethodDto[]> {
    return this.cash.methods();
  }

  @Post('payment-methods')
  @RequirePermissions('settings:update')
  createMethod(
    @Body(new ZodValidationPipe(paymentMethodSchema)) body: PaymentMethodInput,
  ): Promise<PaymentMethodDto> {
    return this.cash.createMethod(body);
  }

  @Put('payment-methods/:id')
  @RequirePermissions('settings:update')
  updateMethod(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(paymentMethodSchema)) body: PaymentMethodInput,
  ): Promise<PaymentMethodDto> {
    return this.cash.updateMethod(id, body);
  }

  /** Journée de caisse : `?date=AAAA-MM-JJ`, aujourd'hui par défaut. */
  @Get('cash/day')
  @RequirePermissions('sales:create', 'payments:create')
  day(@Query('date') date: string | undefined, @CurrentUser() user: AuthUser): Promise<CashDayDto> {
    return this.cash.day(date, user);
  }

  /** Clôture d'une journée : renvoie la journée, désormais figée. */
  @Post('cash-closures')
  @RequirePermissions('cash-closure:create')
  closeDay(
    @Body(new ZodValidationPipe(closeCashDaySchema)) body: CloseCashDayInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CashDayDto> {
    return this.cash.closeDay(body, user);
  }

  @Post('sales')
  @RequirePermissions('sales:create', 'sales:finalize')
  createSale(
    @Body(new ZodValidationPipe(createSaleSchema)) body: CreateSaleInput,
    @CurrentUser() user: AuthUser,
  ): Promise<SaleDto> {
    return this.cash.createSale(body, user, hasPermission(user.role, 'sales:discount'));
  }

  @Post('sales/:id/void')
  @RequirePermissions('sales:void')
  voidSale(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(voidSchema)) body: VoidInput,
    @CurrentUser() user: AuthUser,
  ): Promise<SaleDto> {
    return this.cash.voidSale(id, body.reason, user);
  }

  @Post('payments')
  @RequirePermissions('payments:create')
  createPayment(
    @Body(new ZodValidationPipe(createPaymentSchema)) body: CreatePaymentInput,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentDto> {
    return this.cash.createPayment(body, user);
  }

  /** Encaissement sur une commande du site. */
  @Post('orders/:id/payments')
  @RequirePermissions('payments:create')
  payOrder(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(orderPaymentSchema)) body: OrderPaymentInput,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentDto> {
    return this.cash.payOrder(id, body, user);
  }

  @Post('payments/:id/void')
  @RequirePermissions('payments:void')
  voidPayment(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(voidSchema)) body: VoidInput,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentDto> {
    return this.cash.voidPayment(
      id,
      body.reason,
      user,
      hasPermission(user.role, 'payments:refund'),
    );
  }

  @Post('payments/:id/refunds')
  @RequirePermissions('payments:refund')
  refund(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(refundSchema)) body: RefundInput,
    @CurrentUser() user: AuthUser,
  ): Promise<PaymentDto> {
    return this.cash.refund(id, body, user);
  }
}
