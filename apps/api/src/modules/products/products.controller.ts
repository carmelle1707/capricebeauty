import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import {
  hasPermission,
  type ProductCategoryDto,
  type ProductDto,
  type PublicProductCategoryDto,
} from '@caprice/types';
import {
  type ProductCategoryInput,
  productCategorySchema,
  type ProductCreateInput,
  productCreateSchema,
  type ProductInput,
  productSchema,
  type StockEntryInput,
  stockEntrySchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { ProductsService } from './products.service.js';

const uuid = new ParseUUIDPipe();
const seesCost = (user: AuthUser) => hasPermission(user.role, 'products:read-cost');

@Controller()
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get('public/products')
  @Public()
  publicCatalog(): Promise<PublicProductCategoryDto[]> {
    return this.products.publicCatalog();
  }

  @Get('products/catalog')
  @RequirePermissions('products:read')
  catalog(@CurrentUser() user: AuthUser): Promise<ProductCategoryDto[]> {
    return this.products.catalog(seesCost(user));
  }

  @Post('product-categories')
  @RequirePermissions('products:manage')
  createCategory(
    @Body(new ZodValidationPipe(productCategorySchema)) body: ProductCategoryInput,
  ): Promise<ProductCategoryDto> {
    return this.products.createCategory(body);
  }

  @Put('product-categories/:id')
  @RequirePermissions('products:manage')
  updateCategory(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(productCategorySchema)) body: ProductCategoryInput,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductCategoryDto> {
    return this.products.updateCategory(id, body, seesCost(user));
  }

  @Post('products')
  @RequirePermissions('products:manage')
  createProduct(
    @Body(new ZodValidationPipe(productCreateSchema)) body: ProductCreateInput,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductDto> {
    return this.products.createProduct(body, user);
  }

  @Put('products/:id')
  @RequirePermissions('products:manage')
  updateProduct(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(productSchema)) body: ProductInput,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductDto> {
    return this.products.updateProduct(id, body, seesCost(user));
  }

  @Post('products/:id/stock-movements')
  @RequirePermissions('inventory:adjust')
  addStockEntry(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(stockEntrySchema)) body: StockEntryInput,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductDto> {
    return this.products.addStockEntry(id, body, user, seesCost(user));
  }
}
