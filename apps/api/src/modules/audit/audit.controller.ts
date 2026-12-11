import { Controller, Get, Query } from '@nestjs/common';
import type { AuditLogDto, Paginated } from '@caprice/types';
import { auditQuerySchema, type AuditQuery } from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequireAnyPermission } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { AuditService } from './audit.service.js';

@Controller('audit')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequireAnyPermission('audit:read-business', 'audit:read-technical')
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(auditQuerySchema)) query: AuditQuery,
  ): Promise<Paginated<AuditLogDto>> {
    return this.audit.list(user, query);
  }
}
