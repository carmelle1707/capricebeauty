import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { AUTH_COOKIES, type SessionSummary, type SessionUser } from '@caprice/types';
import {
  type ChangePasswordInput,
  changePasswordSchema,
  type LoginInput,
  loginSchema,
  type ResetPasswordConfirmInput,
  resetPasswordConfirmSchema,
} from '@caprice/validation';
import type { Response } from 'express';
import type { AppRequest, AuthUser } from '../../common/auth-user.js';
import {
  AllowPendingPasswordChange,
  Authenticated,
  CurrentUser,
  Public,
  SkipCsrf,
} from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import type { Env } from '../../config/env.js';
import { clearAuthCookies, ensureCsrfCookie, setAuthCookies } from './auth-cookies.js';
import { AuthService, type ClientMeta } from './auth.service.js';
import { type IssuedSession, SessionService } from './session.service.js';
import { TokenService } from './token.service.js';

/** Limite de tentatives par minute et par IP, lue à chaque requête (modifiable par l'environnement). */
const loginRateLimit = () => Number(process.env.LOGIN_RATE_LIMIT ?? 10);

function clientMeta(req: AppRequest): ClientMeta {
  return { ipAddress: req.ip ?? null, userAgent: req.header('user-agent')?.slice(0, 300) ?? null };
}

function cookie(req: AppRequest, name: string): string | undefined {
  return (req.cookies as Record<string, string | undefined>)[name];
}

@Controller('auth')
export class AuthController {
  private readonly secureCookies: boolean;

  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly tokens: TokenService,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookies = config.get('COOKIE_SECURE', { infer: true });
  }

  private async issueCookies(
    req: AppRequest,
    res: Response,
    session: IssuedSession,
  ): Promise<void> {
    const accessToken = await this.tokens.signAccess(session.userId, session.sessionId);
    setAuthCookies(
      res,
      { secure: this.secureCookies, accessTtlSeconds: this.tokens.accessTtlSeconds },
      {
        accessToken,
        refreshToken: session.refreshToken,
        refreshExpiresAt: session.expiresAt,
        persistent: session.persistent,
      },
      cookie(req, AUTH_COOKIES.csrf),
    );
  }

  @Post('login')
  @Public()
  @SkipCsrf()
  @HttpCode(200)
  @Throttle({ default: { limit: loginRateLimit, ttl: 60_000 } })
  async login(
    @Req() req: AppRequest,
    @Res({ passthrough: true }) res: Response,
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
  ): Promise<SessionUser> {
    const { user, session } = await this.auth.login(body, clientMeta(req));
    await this.issueCookies(req, res, session);
    return user;
  }

  @Post('refresh')
  @Public()
  @HttpCode(204)
  async refresh(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    const refreshToken = cookie(req, AUTH_COOKIES.refresh);
    if (!refreshToken) {
      clearAuthCookies(res, this.secureCookies);
      throw new UnauthorizedException({
        code: 'REFRESH_INVALID',
        message: 'Session expirée. Merci de vous reconnecter.',
      });
    }
    try {
      const session = await this.sessions.rotate(refreshToken, clientMeta(req));
      await this.issueCookies(req, res, session);
    } catch (error) {
      clearAuthCookies(res, this.secureCookies);
      throw error;
    }
  }

  /** Publique : doit fonctionner même avec un jeton d'accès expiré. Protégée par CSRF. */
  @Post('logout')
  @Public()
  @HttpCode(204)
  async logout(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    const refreshToken = cookie(req, AUTH_COOKIES.refresh);
    if (refreshToken) {
      const session = await this.sessions.findByRefreshToken(refreshToken);
      if (session && !session.revokedAt) {
        await this.auth.logout(session.id, {
          id: session.userId,
          role: session.user.role,
        });
      }
    }
    clearAuthCookies(res, this.secureCookies);
  }

  @Post('logout-all')
  @Authenticated()
  @AllowPendingPasswordChange()
  @HttpCode(204)
  async logoutAll(
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logoutAll(user);
    clearAuthCookies(res, this.secureCookies);
  }

  @Get('me')
  @Authenticated()
  @AllowPendingPasswordChange()
  me(@CurrentUser() user: AuthUser): Promise<SessionUser> {
    return this.auth.me(user);
  }

  /** Fournit (ou confirme) le cookie CSRF, par exemple après son expiration. */
  @Get('csrf')
  @Public()
  csrf(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response): { token: string } {
    return { token: ensureCsrfCookie(res, this.secureCookies, cookie(req, AUTH_COOKIES.csrf)) };
  }

  @Post('change-password')
  @Authenticated()
  @AllowPendingPasswordChange()
  @HttpCode(204)
  changePassword(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordInput,
  ): Promise<void> {
    return this.auth.changePassword(user, body);
  }

  @Post('password-reset/confirm')
  @Public()
  @SkipCsrf()
  @HttpCode(204)
  @Throttle({ default: { limit: loginRateLimit, ttl: 60_000 } })
  confirmReset(
    @Body(new ZodValidationPipe(resetPasswordConfirmSchema)) body: ResetPasswordConfirmInput,
  ): Promise<void> {
    return this.auth.confirmPasswordReset(body);
  }

  @Get('sessions')
  @Authenticated()
  sessionsList(@CurrentUser() user: AuthUser): Promise<SessionSummary[]> {
    return this.auth.listOwnSessions(user);
  }

  @Delete('sessions/:id')
  @Authenticated()
  @HttpCode(204)
  async revokeOwnSession(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    const own = await this.sessions.listActive(user.id);
    if (!own.some((s) => s.id === id)) {
      throw new NotFoundException({ code: 'NOT_FOUND', message: 'Session introuvable.' });
    }
    await this.auth.logout(id, { id: user.id, role: user.role });
  }
}
