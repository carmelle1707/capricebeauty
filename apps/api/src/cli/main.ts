import 'reflect-metadata';
import { parseArgs } from 'node:util';
import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { emailSchema } from '@caprice/validation';
import { validateEnv } from '../config/env.js';
import type { Role } from '../generated/prisma/enums.js';
import { AuditModule } from '../modules/audit/audit.module.js';
import { AuditService } from '../modules/audit/audit.service.js';
import { generateTemporaryPassword } from '../modules/auth/crypto.js';
import { PasswordService } from '../modules/auth/password.service.js';
import { SessionService } from '../modules/auth/session.service.js';
import { AuthModule } from '../modules/auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Administration serveur des comptes sensibles (direction, administration technique).
 * Ces opérations ne sont volontairement pas exposées par l'API (docs/04, règles 5 et 8).
 *
 *   pnpm --filter @caprice/api cli create-owner --email … --name "…"
 *   pnpm --filter @caprice/api cli create-super-admin --email … --name "…"
 *   pnpm --filter @caprice/api cli reset-password --email …
 *   pnpm --filter @caprice/api cli enable --email …
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    PrismaModule,
    AuditModule,
    AuthModule,
  ],
})
class CliModule {}

const USAGE = `Commandes :
  create-owner        --email <e-mail> --name "<nom affiché>"
  create-super-admin  --email <e-mail> --name "<nom affiché>"
  reset-password      --email <e-mail>
  enable              --email <e-mail>`;

class CliError extends Error {}

async function main(): Promise<void> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { email: { type: 'string' }, name: { type: 'string' } },
  });
  const command = positionals[0];
  if (!command) throw new CliError(USAGE);

  const emailResult = emailSchema.safeParse(values.email);
  if (!emailResult.success) throw new CliError('Adresse e-mail manquante ou invalide (--email).');
  const email = emailResult.data;

  const app = await NestFactory.createApplicationContext(CliModule, { logger: ['error', 'warn'] });
  try {
    const prisma = app.get(PrismaService);
    const passwords = app.get(PasswordService);
    const sessions = app.get(SessionService);
    const audit = app.get(AuditService);

    const printTemporaryPassword = (password: string) => {
      process.stdout.write(
        `\nMot de passe temporaire (affiché une seule fois, à changer à la première connexion) :\n\n  ${password}\n\n`,
      );
    };

    switch (command) {
      case 'create-owner':
      case 'create-super-admin': {
        const role: Role = command === 'create-owner' ? 'OWNER' : 'SUPER_ADMIN';
        const displayName = values.name?.trim();
        if (!displayName || displayName.length < 2) {
          throw new CliError('Nom affiché manquant (--name).');
        }
        if (await prisma.user.findUnique({ where: { email } })) {
          throw new CliError('Un compte existe déjà avec cette adresse e-mail.');
        }
        const password = generateTemporaryPassword();
        await prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              email,
              displayName,
              role,
              passwordHash: await passwords.hash(password),
              mustChangePassword: true,
            },
          });
          await audit.log(
            {
              action: 'user.created',
              entityType: 'User',
              entityId: user.id,
              actor: null,
              after: { email, displayName, role, via: 'cli' },
            },
            tx,
          );
        });
        process.stdout.write(`Compte ${role} créé pour ${email}.\n`);
        printTemporaryPassword(password);
        break;
      }

      case 'reset-password': {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) throw new CliError('Compte introuvable.');
        const password = generateTemporaryPassword();
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: user.id },
            data: {
              passwordHash: await passwords.hash(password),
              mustChangePassword: true,
              failedLoginCount: 0,
              lockedUntil: null,
            },
          });
          await sessions.revokeAllForUser(user.id, 'password_reset', undefined, tx);
          await audit.log(
            {
              action: 'user.password_reset_cli',
              entityType: 'User',
              entityId: user.id,
              actor: null,
            },
            tx,
          );
        });
        process.stdout.write(`Mot de passe réinitialisé pour ${email}. Sessions fermées.\n`);
        printTemporaryPassword(password);
        break;
      }

      case 'enable': {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) throw new CliError('Compte introuvable.');
        await prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: user.id },
            data: { isActive: true, failedLoginCount: 0, lockedUntil: null },
          });
          await audit.log(
            { action: 'user.enabled_cli', entityType: 'User', entityId: user.id, actor: null },
            tx,
          );
        });
        process.stdout.write(`Compte ${email} réactivé.\n`);
        break;
      }

      default:
        throw new CliError(`Commande inconnue : ${command}\n\n${USAGE}`);
    }
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  if (error instanceof CliError) {
    process.stderr.write(`${error.message}\n`);
  } else {
    new Logger('CLI').error(error);
  }
  process.exitCode = 1;
});
