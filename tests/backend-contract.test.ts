import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { branches, products } from '../src/mocks/catalog';
import { AutoCountApiProvider } from '../src/providers/autocount';
import { createInventoryProvider } from '../src/config/inventory';

afterEach(() => vi.unstubAllGlobals());

it('keeps the embedded backend catalog aligned with frontend fixtures', () => {
  const fixture = JSON.parse(readFileSync('backend/SlhSmartStock.Api/Fixtures/inventory.json', 'utf8'));
  expect(fixture).toEqual({ branches, products });
});

it.each(['api', 'api-mock', 'autocount'])('selects HTTP mode for %s', mode => {
  const provider = createInventoryProvider({ VITE_INVENTORY_MODE: mode });
  expect(provider).toBeInstanceOf(AutoCountApiProvider);
  expect((provider as AutoCountApiProvider).dataMode).toBe(mode === 'autocount' ? 'autocount' : 'mock');
});

it('checks the server data mode before reporting a connection', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    data: { connected: true, source: 'api', dataMode: 'mock', checkedAt: new Date().toISOString() },
    retrievedAt: new Date().toISOString(),
  })));
  await expect(new AutoCountApiProvider('', 'mock').checkConnectionStatus()).resolves.toMatchObject({ dataMode: 'mock' });
  await expect(new AutoCountApiProvider('', 'autocount').checkConnectionStatus()).rejects.toMatchObject({ code: 'integration_unavailable' });
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    data: { connected: true, source: 'api', dataMode: 'autocount', checkedAt: new Date().toISOString() },
    retrievedAt: new Date().toISOString(),
  })));
  await expect(new AutoCountApiProvider('', 'mock').checkConnectionStatus()).rejects.toMatchObject({ code: 'mode_mismatch' });
});
