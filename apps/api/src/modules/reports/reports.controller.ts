import { Controller, Get } from '@nestjs/common';
import { hasPermission, type TodayDto } from '@caprice/types';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { TodayService } from './today.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly todayService: TodayService) {}

  /** Activité du jour pour l'accueil de la réception (et de la direction). */
  @Get('today')
  @RequirePermissions('reports:today', 'appointments:read')
  today(@CurrentUser() user: AuthUser): Promise<TodayDto> {
    return this.todayService.today(hasPermission(user.role, 'orders:read'));
  }
}
