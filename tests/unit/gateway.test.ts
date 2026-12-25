import { describe, it, expect, beforeEach } from 'vitest';
import { NullGateway, getGateway, __resetGatewayForTests } from '../../src/data/gateway';

beforeEach(() => {
  __resetGatewayForTests();
});

describe('NullGateway', () => {
  it('is disabled and inert', async () => {
    const g = new NullGateway();
    expect(g.enabled).toBe(false);
    await expect(g.recordVisit()).resolves.toBeUndefined();
    await expect(g.listBookmarks()).resolves.toEqual([]);
    await expect(g.saveBookmark()).resolves.toBeNull();
    await expect(g.deleteBookmark()).resolves.toBeUndefined();
  });
});

describe('getGateway', () => {
  it('falls back to NullGateway when Supabase env is absent', () => {
    // No VITE_SUPABASE_* configured in the test environment.
    const g = getGateway();
    expect(g.enabled).toBe(false);
    expect(g).toBeInstanceOf(NullGateway);
  });

  it('memoizes the gateway instance', () => {
    expect(getGateway()).toBe(getGateway());
  });
});
