import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import type { PasswordResetIssued, SessionSummary, UserSummary } from '@caprice/types';
import {
  type CreateStaffUserInput,
  createStaffUserSchema,
  type ReasonInput,
  reasonSchema,
  type UpdateUserInput,
  updateUserSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequireAnyPermission, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { UsersService } from './users.service.js';

const uuid = new ParseUUIDPipe({ version: '7' });

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @RequirePermissions('users:read')
  list(): Promise<UserSummary[]> {
    return this.users.list();
  }

  @Post()
  @RequirePermissions('users:manage-staff')
  create(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createStaffUserSchema)) body: CreateStaffUserInput,
  ): Promise<{ user: UserSummary; passwordSetup: PasswordResetIssued }> {
    return this.users.createStaff(actor, body);
  }

  @Get(':id')
  @RequirePermissions('users:read')
  get(@Param('id', uuid) id: string): Promise<UserSummary> {
    return this.users.get(id);
  }

  @Patch(':id')
  @RequireAnyPermission('users:manage-staff', 'users:manage-owner')
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(updateUserSchema)) body: UpdateUserInput,
  ): Promise<UserSummary> {
    return this.users.update(actor, id, body);
  }

  @Post(':id/disable')
  @HttpCode(200)
  @RequireAnyPermission('users:manage-staff', 'users:manage-owner')
  disable(
    @CurrentUser() actor: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonInput,
  ): Promise<UserSummary> {
    return this.users.setActive(actor, id, false, body.reason);
  }

  @Post(':id/enable')
  @HttpCode(200)
  @RequireAnyPermission('users:manage-staff', 'users:manage-owner')
  enable(
    @CurrentUser() actor: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonInput,
  ): Promise<UserSummary> {
    return this.users.setActive(actor, id, true, body.reason);
  }

  @Post(':id/reset-password')
  @HttpCode(200)
  @RequireAnyPermission('users:manage-staff', 'users:manage-owner')
  resetPassword(
    @CurrentUser() actor: AuthUser,
    @Param('id', uuid) id: string,
  ): Promise<PasswordResetIssued> {
    return this.users.issuePasswordReset(actor, id);
  }

  @Get(':id/sessions')
  @RequirePermissions('users:read', 'sessions:revoke')
  sessions(@Param('id', uuid) id: string): Promise<SessionSummary[]> {
    return this.users.listSessions(id);
  }

  @Post(':id/sessions/revoke')
  @HttpCode(200)
  @RequirePermissions('sessions:revoke')
  async revokeSessions(
    @CurrentUser() actor: AuthUser,
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(reasonSchema)) body: ReasonInput,
  ): Promise<{ sessionsRevoked: number }> {
    return { sessionsRevoked: await this.users.revokeSessions(actor, id, body.reason) };
  }
}
