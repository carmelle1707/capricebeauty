import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import type {
  ClosureDayDto,
  OpeningHourDto,
  PublicSettingsDto,
  SalonSettingsDto,
} from '@caprice/types';
import {
  type ClosureDayInput,
  closureDaySchema,
  type OpeningHoursInput,
  openingHoursSchema,
  type UpdateSalonSettingsInput,
  updateSalonSettingsSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, Public, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { SettingsService } from './settings.service.js';

@Controller()
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('public/settings')
  @Public()
  getPublic(): Promise<PublicSettingsDto> {
    return this.settings.getPublic();
  }

  @Get('settings')
  @RequirePermissions('settings:read')
  get(): Promise<SalonSettingsDto> {
    return this.settings.get();
  }

  @Patch('settings')
  @RequirePermissions('settings:update')
  update(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateSalonSettingsSchema)) body: UpdateSalonSettingsInput,
  ): Promise<SalonSettingsDto> {
    return this.settings.update(body, user.id);
  }

  @Put('settings/opening-hours')
  @RequirePermissions('settings:update')
  replaceOpeningHours(
    @Body(new ZodValidationPipe(openingHoursSchema)) body: OpeningHoursInput,
  ): Promise<OpeningHourDto[]> {
    return this.settings.replaceOpeningHours(body);
  }

  @Post('settings/closures')
  @RequirePermissions('settings:update')
  addClosure(
    @Body(new ZodValidationPipe(closureDaySchema)) body: ClosureDayInput,
  ): Promise<ClosureDayDto> {
    return this.settings.addClosure(body);
  }

  @Delete('settings/closures/:id')
  @HttpCode(204)
  @RequirePermissions('settings:update')
  removeClosure(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.settings.removeClosure(id);
  }
}
