import { afterEach, expect, it, vi } from 'vitest';
import { resolveConfig } from 'vite';

afterEach(() => vi.unstubAllEnvs());

it('keeps local and Pages apps independent of a backend despite old API settings', async () => {
  vi.stubEnv('VITE_INVENTORY_MODE', 'api-mock');
  vi.stubEnv('VITE_INVENTORY_API_BASE_URL', '');
  vi.stubEnv('SLH_DEV_API_TARGET', 'http://127.0.0.1:5080');
  const development = await resolveConfig({ mode: 'development' }, 'serve');
  expect(development.server.proxy).toBeUndefined();
  const pages = await resolveConfig({ mode: 'pages' }, 'build');
  expect(pages.server.proxy).toBeUndefined();
});

it('uses the published catalog and defaults even with old API environment settings', async () => {
  vi.stubEnv('VITE_INVENTORY_MODE', 'api-mock');
  vi.stubEnv('VITE_INVENTORY_API_BASE_URL', '');
  vi.stubEnv('SLH_DEV_API_TARGET', 'https://example.com');
  vi.resetModules();
  const { inventory, inventoryModeLabel, refreshSeconds } = await import('../src/config/inventory');
  expect(inventory.mode).toBe('mock');
  expect(inventoryModeLabel).toBe('Frontend mock');
  expect(refreshSeconds).toBe(15);
  await expect(inventory.getProductDetails('1443')).resolves.toMatchObject({ stockTotal: { baseQuantity: '593' } });
});
