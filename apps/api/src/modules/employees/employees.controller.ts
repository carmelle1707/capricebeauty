import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { AbsenceCreatedDto, EmployeeDto } from '@caprice/types';
import {
  type AbsenceInput,
  absenceSchema,
  type EmployeeInput,
  employeeSchema,
} from '@caprice/validation';
import type { AuthUser } from '../../common/auth-user.js';
import { CurrentUser, RequirePermissions } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import { EmployeesService } from './employees.service.js';

const uuid = new ParseUUIDPipe();

@Controller('employees')
export class EmployeesController {
  constructor(private readonly employees: EmployeesService) {}

  /** `?active=1` : personnel en activité seulement (listes de choix du planning). */
  @Get()
  @RequirePermissions('employees:read')
  list(@Query('active') active?: string): Promise<EmployeeDto[]> {
    return this.employees.list(active === '1' || active === 'true');
  }

  @Post()
  @RequirePermissions('employees:manage')
  create(
    @Body(new ZodValidationPipe(employeeSchema)) body: EmployeeInput,
    @CurrentUser() user: AuthUser,
  ): Promise<EmployeeDto> {
    return this.employees.create(body, user);
  }

  @Put(':id')
  @RequirePermissions('employees:manage')
  update(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(employeeSchema)) body: EmployeeInput,
    @CurrentUser() user: AuthUser,
  ): Promise<EmployeeDto> {
    return this.employees.update(id, body, user);
  }

  @Post(':id/absences')
  @RequirePermissions('employees:manage')
  addAbsence(
    @Param('id', uuid) id: string,
    @Body(new ZodValidationPipe(absenceSchema)) body: AbsenceInput,
  ): Promise<AbsenceCreatedDto> {
    return this.employees.addAbsence(id, body);
  }

  @Delete(':id/absences/:absenceId')
  @RequirePermissions('employees:manage')
  removeAbsence(
    @Param('id', uuid) id: string,
    @Param('absenceId', uuid) absenceId: string,
  ): Promise<EmployeeDto> {
    return this.employees.removeAbsence(id, absenceId);
  }
}
