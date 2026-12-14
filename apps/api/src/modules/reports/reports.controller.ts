import { Controller, Get, Query } from '@nestjs/common';
import { hasPermission, type OverviewDto, type TodayDto } from '@caprice/types';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { OVERVIEW_PERIODS, OverviewService } from './overview.service.js';
import { TodayService } from './today.service.js';

@Controller('reports')
export class ReportsController {
  constructor(
    private readonly todayService: TodayService,
    private readonly overviewService: OverviewService,
  ) {}

  /** Activité du jour pour l'accueil de la réception (et de la direction). */
  @Get('today')
  @RequirePermissions('reports:today', 'appointments:read')
  today(@CurrentUser() user: AuthUser): Promise<TodayDto> {
    return this.todayService.today({
      orders: hasPermission(user.role, 'orders:read'),
      cash: hasPermission(user.role, 'payments:create'),
    });
  }

  /** Synthèse de la période pour la patronne : `?days=7|30|90` (7 par défaut). */
  @Get('overview')
  @RequirePermissions('reports:read')
  overview(@Query('days') days?: string): Promise<OverviewDto> {
    const n = Number(days);
    const period = (OVERVIEW_PERIODS as readonly number[]).includes(n) ? n : 7;
    return this.overviewService.overview(period);
  }
}
