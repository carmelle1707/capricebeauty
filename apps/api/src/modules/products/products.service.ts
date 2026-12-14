import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  ProductCategoryDto,
  ProductDto,
  PublicProductCategoryDto,
  PublicProductDto,
} from '@caprice/types';
import {
  type ProductCategoryInput,
  type ProductCreateInput,
  type ProductInput,
  slugify,
  type StockEntryInput,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { Prisma, type Product, type ProductCategory } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

type Db = PrismaService | Prisma.TransactionClient;

const ORDER = [{ position: 'asc' }, { name: 'asc' }] as const;

/** Disponible à la commande : stock non suivi, ou stock libre (hors réservations) positif. */
export function isAvailable(
  row: Pick<Product, 'trackStock' | 'stockQuantity' | 'reservedQuantity'>,
) {
  return !row.trackStock || row.stockQuantity - row.reservedQuantity > 0;
}

function toPublicProduct(row: Product): PublicProductDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: row.price,
    available: isAvailable(row),
  };
}

function toProductDto(row: Product, withCost: boolean): ProductDto {
  return {
    ...toPublicProduct(row),
    categoryId: row.categoryId,
    costPrice: withCost ? row.costPrice : null,
    trackStock: row.trackStock,
    stockQuantity: row.stockQuantity,
    reservedQuantity: row.reservedQuantity,
    lowStockThreshold: row.lowStockThreshold,
    isPublic: row.isPublic,
    isActive: row.isActive,
    position: row.position,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toCategoryDto(
  row: ProductCategory & { products: Product[] },
  withCost: boolean,
): ProductCategoryDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    position: row.position,
    isPublic: row.isPublic,
    isActive: row.isActive,
    products: row.products.map((p) => toProductDto(p, withCost)),
  };
}

function categorySnapshot(row: ProductCategory) {
  const { id, name, slug, position, isPublic, isActive } = row;
  return { id, name, slug, position, isPublic, isActive };
}

const notFound = (what: string) =>
  new NotFoundException({ code: 'NOT_FOUND', message: `${what} introuvable.` });

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Boutique : catégories visibles ayant au moins un produit publié. */
  async publicCatalog(): Promise<PublicProductCategoryDto[]> {
    const rows = await this.prisma.productCategory.findMany({
      where: { isActive: true, isPublic: true },
      orderBy: [...ORDER],
      include: {
        products: { where: { isActive: true, isPublic: true }, orderBy: [...ORDER] },
      },
    });
    return rows
      .filter((c) => c.products.length > 0)
      .map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        products: c.products.map(toPublicProduct),
      }));
  }

  /** Catalogue complet ; le prix d'achat n'est transmis qu'aux rôles autorisés. */
  async catalog(withCost: boolean): Promise<ProductCategoryDto[]> {
    const rows = await this.prisma.productCategory.findMany({
      orderBy: [...ORDER],
      include: { products: { orderBy: [...ORDER] } },
    });
    return rows.map((c) => toCategoryDto(c, withCost));
  }

  async createCategory(input: ProductCategoryInput): Promise<ProductCategoryDto> {
    return this.prisma.$transaction(async (tx) => {
      const slug = await this.uniqueSlug(tx, 'category', input.name);
      const row = await tx.productCategory.create({ data: { ...input, slug } });
      await this.audit.log(
        {
          action: 'product_category.created',
          entityType: 'ProductCategory',
          entityId: row.id,
          after: categorySnapshot(row),
        },
        tx,
      );
      return toCategoryDto({ ...row, products: [] }, false);
    });
  }

  async updateCategory(
    id: string,
    input: ProductCategoryInput,
    withCost: boolean,
  ): Promise<ProductCategoryDto> {
    const before = await this.prisma.productCategory.findUnique({ where: { id } });
    if (!before) throw notFound('Catégorie');
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.productCategory.update({
        where: { id },
        data: input,
        include: { products: { orderBy: [...ORDER] } },
      });
      await this.audit.log(
        {
          action: 'product_category.updated',
          entityType: 'ProductCategory',
          entityId: id,
          before: categorySnapshot(before),
          after: categorySnapshot(row),
        },
        tx,
      );
      return toCategoryDto(row, withCost);
    });
  }

  /** Création, avec le stock compté au départ enregistré comme mouvement « stock initial ». */
  async createProduct(input: ProductCreateInput, actor: AuthUser): Promise<ProductDto> {
    await this.assertCategory(input.categoryId);
    const { initialStock, ...data } = input;
    const stock = data.trackStock ? initialStock : 0;
    return this.prisma.$transaction(async (tx) => {
      const slug = await this.uniqueSlug(tx, 'product', data.name);
      const row = await tx.product.create({ data: { ...data, slug, stockQuantity: stock } });
      if (stock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: row.id,
            type: 'INITIAL',
            quantity: stock,
            stockAfter: stock,
            createdById: actor.id,
          },
        });
      }
      const dto = toProductDto(row, true);
      await this.audit.log(
        { action: 'product.created', entityType: 'Product', entityId: row.id, after: dto },
        tx,
      );
      return dto;
    });
  }

  /** Remplacement des informations ; le stock ne change jamais ici. */
  async updateProduct(id: string, input: ProductInput, withCost: boolean): Promise<ProductDto> {
    const before = await this.prisma.product.findUnique({ where: { id } });
    if (!before) throw notFound('Produit');
    await this.assertCategory(input.categoryId);
    // Sans le droit de voir le prix d'achat, on ne peut pas non plus l'effacer par mégarde.
    const data = withCost ? input : { ...input, costPrice: before.costPrice };
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.product.update({ where: { id }, data });
      await this.audit.log(
        {
          action: 'product.updated',
          entityType: 'Product',
          entityId: id,
          before: toProductDto(before, true),
          after: toProductDto(row, true),
        },
        tx,
      );
      return toProductDto(row, withCost);
    });
  }

  /**
   * Mouvement de stock saisi à la main. La ligne du produit est verrouillée le temps du calcul :
   * deux saisies simultanées ne peuvent pas se perdre. Le stock ne descend jamais sous zéro.
   */
  async addStockEntry(
    id: string,
    input: StockEntryInput,
    actor: AuthUser,
    withCost: boolean,
  ): Promise<ProductDto> {
    return this.prisma.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw<{ stockQuantity: number; trackStock: boolean }[]>`
        SELECT "stockQuantity", "trackStock" FROM products WHERE id = ${id}::uuid FOR UPDATE`;
      if (!locked) throw notFound('Produit');
      if (!locked.trackStock) {
        throw new ConflictException({
          code: 'STOCK_NOT_TRACKED',
          message: 'Le stock de ce produit n’est pas suivi.',
        });
      }
      const delta =
        input.type === 'PURCHASE'
          ? input.quantity
          : input.type === 'LOSS'
            ? -input.quantity
            : input.quantity - locked.stockQuantity;
      const stockAfter = locked.stockQuantity + delta;
      if (stockAfter < 0) {
        throw new ConflictException({
          code: 'INSUFFICIENT_STOCK',
          message: `Stock insuffisant : ${locked.stockQuantity} en stock.`,
        });
      }
      if (delta === 0) {
        throw new ConflictException({
          code: 'NO_CHANGE',
          message: 'Le stock compté est déjà celui enregistré.',
        });
      }
      await tx.stockMovement.create({
        data: {
          productId: id,
          type: input.type,
          quantity: delta,
          stockAfter,
          reason: input.reason,
          createdById: actor.id,
        },
      });
      const row = await tx.product.update({ where: { id }, data: { stockQuantity: stockAfter } });
      await this.audit.log(
        {
          action: 'stock.adjusted',
          entityType: 'Product',
          entityId: id,
          before: { stockQuantity: locked.stockQuantity },
          after: { stockQuantity: stockAfter, type: input.type, delta },
          reason: input.reason,
        },
        tx,
      );
      return toProductDto(row, withCost);
    });
  }

  private async assertCategory(id: string): Promise<void> {
    const exists = await this.prisma.productCategory.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!exists) {
      throw new ConflictException({
        code: 'CATEGORY_NOT_FOUND',
        message: 'Catégorie introuvable.',
      });
    }
  }

  /** Adresse unique dérivée du nom : « huile-nourrissante », puis « huile-nourrissante-2 »… */
  private async uniqueSlug(db: Db, kind: 'category' | 'product', name: string): Promise<string> {
    const base = slugify(name) || kind;
    const where = { slug: { startsWith: base } };
    const select = { slug: true } as const;
    const rows =
      kind === 'category'
        ? await db.productCategory.findMany({ where, select })
        : await db.product.findMany({ where, select });
    const taken = new Set(rows.map((r) => r.slug));
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n += 1;
    return `${base}-${n}`;
  }
}
