import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import type { DayAppointmentsDto, TodayAppointmentDto } from '@caprice/types';
import {
  type AppointmentStatusInput,
  appointmentStatusSchema,
  type AssignEmployeeInput,
  assignEmployeeSchema,
  type CreateAppointmentInput,
  createAppointmentSchema,
  type ScheduleAppointmentInput,
  scheduleAppointmentSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { AppointmentsService } from './appointments.service.js';

const uuid = new ParseUUIDPipe();

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointments: AppointmentsService) {}

  /** Planning d'une journée : `?date=AAAA-MM-JJ`, aujourd'hui par défaut. */
  @Get()
  @RequirePermissions('appointments:read')
  day(@Query('date') date?: string): Promise<DayAppointmentsDto> {
    return this.appointments.day(date);
  }

  @Post()
  @RequirePermissions('appointments:create')
  create(
    @Body(new ZodValidationPipe(createAppointmentSchema)) body: CreateAppointmentInput,
  ): Promise<TodayAppointmentDto> {
    return this.appointments.create(body);
  }

  /** Confirme une demande du site sur un créneau précis. */
  @Post(':id/schedule')
  @RequirePermissions('appointments:update')
  schedule(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(scheduleAppointmentSchema)) body: ScheduleAppointmentInput,
  ): Promise<TodayAppointmentDto> {
    return this.appointments.schedule(id, body);
  }

  /** Employée chargée du rendez-vous (`null` : pas encore attribué). */
  @Put(':id/employee')
  @RequirePermissions('appointments:update')
  assign(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(assignEmployeeSchema)) body: AssignEmployeeInput,
  ): Promise<TodayAppointmentDto> {
    return this.appointments.assign(id, body);
  }

  @Post(':id/status')
  @RequirePermissions('appointments:update')
  changeStatus(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(appointmentStatusSchema)) body: AppointmentStatusInput,
    @CurrentUser() user: AuthUser,
  ): Promise<TodayAppointmentDto> {
    return this.appointments.changeStatus(id, body, user);
  }
}
