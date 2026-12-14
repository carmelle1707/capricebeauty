import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import type { CustomerCandidateDto, CustomerDetailDto, CustomerListDto } from '@caprice/types';
import {
  type CustomerInput,
  customerSchema,
  type MergeCustomerInput,
  mergeCustomerSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { CustomersService } from './customers.service.js';

const uuid = new ParseUUIDPipe();

@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  /** `?q=` : prénom, nom, e-mail ou chiffres du téléphone. */
  @Get()
  @RequirePermissions('customers:read')
  list(@Query('q') q?: string): Promise<CustomerListDto> {
    return this.customers.list(q);
  }

  /** Doublons probables d'une saisie, avant création ou modification. */
  @Get('duplicates')
  @RequirePermissions('customers:read')
  duplicates(
    @Query('firstName') firstName?: string,
    @Query('lastName') lastName?: string,
    @Query('phone') phone?: string,
    @Query('email') email?: string,
    @Query('excludeId') excludeId?: string,
  ): Promise<CustomerCandidateDto[]> {
    return this.customers.duplicates({ firstName, lastName, phone, email, excludeId });
  }

  @Get(':id')
  @RequirePermissions('customers:read')
  detail(@Param('id', uuid) id: string): Promise<CustomerDetailDto> {
    return this.customers.detail(id);
  }

  @Post()
  @RequirePermissions('customers:create')
  create(
    @Body(new ZodValidationPipe(customerSchema)) body: CustomerInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CustomerDetailDto> {
    return this.customers.create(body, user);
  }

  @Put(':id')
  @RequirePermissions('customers:update')
  update(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(customerSchema)) body: CustomerInput,
  ): Promise<CustomerDetailDto> {
    return this.customers.update(id, body);
  }

  /** La fiche de l'URL est conservée ; `sourceId` est le doublon absorbé. */
  @Post(':id/merge')
  @RequirePermissions('customers:merge')
  merge(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(mergeCustomerSchema)) body: MergeCustomerInput,
    @CurrentUser() user: AuthUser,
  ): Promise<CustomerDetailDto> {
    // La réception fusionne seulement des fiches sans paiement ; la direction, toutes.
    return this.customers.merge(id, body, user.role === 'OWNER');
  }
}
