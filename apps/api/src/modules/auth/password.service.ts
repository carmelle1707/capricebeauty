import { Injectable, type OnModuleInit } from '@nestjs/common';
import argon2 from 'argon2';

/** Paramètres argon2id recommandés par l'OWASP (19 Mio, 2 itérations, 1 fil). */
const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

@Injectable()
export class PasswordService implements OnModuleInit {
  /** Empreinte factice : égalise le temps de réponse quand le compte n'existe pas. */
  private dummyHash = '';

  async onModuleInit(): Promise<void> {
    this.dummyHash = await argon2.hash('caprice-dummy-password', ARGON2_OPTIONS);
  }

  hash(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  /** Effectue une vérification sans résultat, pour ne pas révéler l'existence d'un compte. */
  async verifyDummy(password: string): Promise<void> {
    if (!this.dummyHash) await this.onModuleInit();
    await this.verify(this.dummyHash, password);
  }
}
