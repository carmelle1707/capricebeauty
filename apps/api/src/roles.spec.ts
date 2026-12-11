import { ROLES } from '@caprice/types';
import { describe, expect, it } from 'vitest';
import { Role } from './generated/prisma/enums.js';

describe('Rôles', () => {
  it('les rôles partagés correspondent exactement à l’énumération Prisma', () => {
    expect([...ROLES].sort()).toEqual(Object.values(Role).sort());
  });
});
