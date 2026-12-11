import { describe, expect, it } from 'vitest';
import { cursorPaginationSchema, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from './pagination.js';

describe('cursorPaginationSchema', () => {
  it('applique la taille de page par défaut', () => {
    expect(cursorPaginationSchema.parse({})).toEqual({ limit: DEFAULT_PAGE_SIZE });
  });

  it('convertit la limite reçue en chaîne de requête', () => {
    expect(cursorPaginationSchema.parse({ limit: '50' }).limit).toBe(50);
  });

  it('refuse une limite au-delà du maximum', () => {
    expect(cursorPaginationSchema.safeParse({ limit: MAX_PAGE_SIZE + 1 }).success).toBe(false);
  });

  it('refuse un curseur qui n’est pas un UUID', () => {
    expect(cursorPaginationSchema.safeParse({ cursor: 'abc' }).success).toBe(false);
  });
});
