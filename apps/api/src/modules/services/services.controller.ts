import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import type { PublicServiceCategoryDto, ServiceCategoryDto, ServiceDto } from '@caprice/types';
import {
  type ServiceCategoryInput,
  serviceCategorySchema,
  type ServiceInput,
  serviceSchema,
} from '@caprice/validation';
import { Public, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { ServicesService } from './services.service.js';

/** Les familles de départ sont créées par migration (UUID v4) : pas de contrainte de version. */
const uuid = new ParseUUIDPipe();

@Controller()
export class ServicesController {
  constructor(private readonly services: ServicesService) {}

  @Get('public/services')
  @Public()
  publicCatalog(): Promise<PublicServiceCategoryDto[]> {
    return this.services.publicCatalog();
  }

  @Get('services/catalog')
  @RequirePermissions('services:read')
  catalog(): Promise<ServiceCategoryDto[]> {
    return this.services.catalog();
  }

  @Post('service-categories')
  @RequirePermissions('services:manage')
  createCategory(
    @Body(new ZodValidationPipe(serviceCategorySchema)) body: ServiceCategoryInput,
  ): Promise<ServiceCategoryDto> {
    return this.services.createCategory(body);
  }

  @Put('service-categories/:id')
  @RequirePermissions('services:manage')
  updateCategory(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(serviceCategorySchema)) body: ServiceCategoryInput,
  ): Promise<ServiceCategoryDto> {
    return this.services.updateCategory(id, body);
  }

  @Post('services')
  @RequirePermissions('services:manage')
  createService(
    @Body(new ZodValidationPipe(serviceSchema)) body: ServiceInput,
  ): Promise<ServiceDto> {
    return this.services.createService(body);
  }

  @Put('services/:id')
  @RequirePermissions('services:manage')
  updateService(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(serviceSchema)) body: ServiceInput,
  ): Promise<ServiceDto> {
    return this.services.updateService(id, body);
  }
}
