import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type {
  PublicServiceCategoryDto,
  PublicServiceDto,
  ServiceCategoryDto,
  ServiceDto,
} from '@caprice/types';
import { type ServiceCategoryInput, type ServiceInput, slugify } from '@caprice/validation';
import { Prisma, type Service, type ServiceCategory } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';

type Db = PrismaService | Prisma.TransactionClient;

const ORDER = [{ position: 'asc' }, { name: 'asc' }] as const;

function toPublicService(row: Service): PublicServiceDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.shortDescription,
    priceType: row.priceType,
    price: row.price,
    priceMax: row.priceMax,
    durationMinutes: row.durationMinutes,
  };
}

function toServiceDto(row: Service): ServiceDto {
  return {
    ...toPublicService(row),
    categoryId: row.categoryId,
    isPublic: row.isPublic,
    isActive: row.isActive,
    position: row.position,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toCategoryDto(row: ServiceCategory & { services: Service[] }): ServiceCategoryDto {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    position: row.position,
    isPublic: row.isPublic,
    isActive: row.isActive,
    services: row.services.map(toServiceDto),
  };
}

/** Champs d'une catégorie conservés dans le journal (sans la liste des prestations). */
function categorySnapshot(row: ServiceCategory) {
  const { id, name, slug, description, position, isPublic, isActive } = row;
  return { id, name, slug, description, position, isPublic, isActive };
}

const notFound = (what: string) =>
  new NotFoundException({ code: 'NOT_FOUND', message: `${what} introuvable.` });

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Catalogue publié : familles et prestations actives et visibles, dans l'ordre choisi. */
  async publicCatalog(): Promise<PublicServiceCategoryDto[]> {
    const rows = await this.prisma.serviceCategory.findMany({
      where: { isActive: true, isPublic: true },
      orderBy: [...ORDER],
      include: {
        services: { where: { isActive: true, isPublic: true }, orderBy: [...ORDER] },
      },
    });
    return rows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      services: c.services.map(toPublicService),
    }));
  }

  /** Catalogue complet pour l'espace de gestion. */
  async catalog(): Promise<ServiceCategoryDto[]> {
    const rows = await this.prisma.serviceCategory.findMany({
      orderBy: [...ORDER],
      include: { services: { orderBy: [...ORDER] } },
    });
    return rows.map(toCategoryDto);
  }

  async createCategory(input: ServiceCategoryInput): Promise<ServiceCategoryDto> {
    return this.prisma.$transaction(async (tx) => {
      const slug = await this.uniqueSlug(tx, 'category', input.name);
      const row = await tx.serviceCategory.create({ data: { ...input, slug } });
      await this.audit.log(
        {
          action: 'service_category.created',
          entityType: 'ServiceCategory',
          entityId: row.id,
          after: categorySnapshot(row),
        },
        tx,
      );
      return toCategoryDto({ ...row, services: [] });
    });
  }

  /** Le nom change, l'adresse (slug) reste : les liens déjà partagés continuent de fonctionner. */
  async updateCategory(id: string, input: ServiceCategoryInput): Promise<ServiceCategoryDto> {
    const before = await this.prisma.serviceCategory.findUnique({ where: { id } });
    if (!before) throw notFound('Catégorie');
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.serviceCategory.update({
        where: { id },
        data: input,
        include: { services: { orderBy: [...ORDER] } },
      });
      await this.audit.log(
        {
          action: 'service_category.updated',
          entityType: 'ServiceCategory',
          entityId: id,
          before: categorySnapshot(before),
          after: categorySnapshot(row),
        },
        tx,
      );
      return toCategoryDto(row);
    });
  }

  async createService(input: ServiceInput): Promise<ServiceDto> {
    await this.assertCategory(input.categoryId);
    return this.prisma.$transaction(async (tx) => {
      const slug = await this.uniqueSlug(tx, 'service', input.name);
      const row = await tx.service.create({ data: { ...input, slug } });
      const dto = toServiceDto(row);
      await this.audit.log(
        { action: 'service.created', entityType: 'Service', entityId: row.id, after: dto },
        tx,
      );
      return dto;
    });
  }

  /** Remplacement complet : le tarif est toujours revalidé dans son ensemble. */
  async updateService(id: string, input: ServiceInput): Promise<ServiceDto> {
    const before = await this.prisma.service.findUnique({ where: { id } });
    if (!before) throw notFound('Prestation');
    await this.assertCategory(input.categoryId);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.service.update({ where: { id }, data: input });
      const dto = toServiceDto(row);
      await this.audit.log(
        {
          action: 'service.updated',
          entityType: 'Service',
          entityId: id,
          before: toServiceDto(before),
          after: dto,
        },
        tx,
      );
      return dto;
    });
  }

  private async assertCategory(id: string): Promise<void> {
    const exists = await this.prisma.serviceCategory.findUnique({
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

  /** Adresse unique dérivée du nom : « knotless », puis « knotless-2 »… */
  private async uniqueSlug(db: Db, kind: 'category' | 'service', name: string): Promise<string> {
    const base = slugify(name) || kind;
    const taken = new Set(
      (kind === 'category'
        ? await db.serviceCategory.findMany({
            where: { slug: { startsWith: base } },
            select: { slug: true },
          })
        : await db.service.findMany({
            where: { slug: { startsWith: base } },
            select: { slug: true },
          })
      ).map((r) => r.slug),
    );
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base}-${n}`)) n += 1;
    return `${base}-${n}`;
  }
}
