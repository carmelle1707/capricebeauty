import { describe, expect, it } from 'vitest';
import {
  changePasswordSchema,
  emailSchema,
  loginSchema,
  passwordContainsEmail,
  passwordSchema,
} from './auth.js';

describe('emailSchema', () => {
  it('normalise la casse et les espaces', () => {
    expect(emailSchema.parse('  Patronne@Salon.CI ')).toBe('patronne@salon.ci');
  });

  it('refuse une adresse invalide', () => {
    expect(emailSchema.safeParse('pas-une-adresse').success).toBe(false);
  });
});

describe('passwordSchema', () => {
  it('accepte une phrase de passe longue', () => {
    expect(passwordSchema.safeParse('tresses du samedi matin').success).toBe(true);
  });

  it.each([
    ['trop court', 'Court1!'],
    ['répétitif', 'aaaaaaaaaaaaaaaa'],
    ['trop long', 'x'.repeat(129) + 'abcde'],
  ])('refuse un mot de passe %s', (_label, value) => {
    expect(passwordSchema.safeParse(value).success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('n’applique pas la politique au mot de passe saisi à la connexion', () => {
    expect(loginSchema.safeParse({ email: 'a@b.ci', password: 'x' }).success).toBe(true);
  });

  it('garde la session par défaut, sauf « Se souvenir de moi » décoché', () => {
    expect(loginSchema.parse({ email: 'a@b.ci', password: 'x' }).rememberMe).toBe(true);
    expect(
      loginSchema.parse({ email: 'a@b.ci', password: 'x', rememberMe: false }).rememberMe,
    ).toBe(false);
  });
});

describe('changePasswordSchema', () => {
  it('refuse un nouveau mot de passe identique à l’actuel', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'une phrase assez longue',
      newPassword: 'une phrase assez longue',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['newPassword']);
  });
});

describe('passwordContainsEmail', () => {
  it('détecte l’identifiant de l’e-mail dans le mot de passe', () => {
    expect(passwordContainsEmail('MonCompte-aminata-2027', 'aminata@salon.ci')).toBe(true);
  });

  it('ignore les identifiants très courts', () => {
    expect(passwordContainsEmail('une phrase avec abc', 'abc@salon.ci')).toBe(false);
  });
});
