import { afterEach, expect, it, vi } from 'vitest';
import { resolveConfig } from 'vite';

afterEach(() => vi.unstubAllEnvs());

it('uses a loopback proxy only for local backend mock development', async () => {
  vi.stubEnv('VITE_INVENTORY_MODE', 'api-mock');
  vi.stubEnv('VITE_INVENTORY_API_BASE_URL', '');
  vi.stubEnv('SLH_DEV_API_TARGET', 'http://127.0.0.1:5080');
  const development = await resolveConfig({ mode: 'development' }, 'serve');
  expect(development.server.host).toBe('127.0.0.1');
  expect(development.server.proxy?.['/api']).toMatchObject({ target: 'http://127.0.0.1:5080' });
  const pages = await resolveConfig({ mode: 'pages' }, 'build');
  expect(pages.server.proxy).toBeUndefined();
});

it('rejects non-local proxy targets', async () => {
  vi.stubEnv('VITE_INVENTORY_MODE', 'api-mock');
  vi.stubEnv('VITE_INVENTORY_API_BASE_URL', '');
  vi.stubEnv('SLH_DEV_API_TARGET', 'https://example.com');
  await expect(resolveConfig({ mode: 'development' }, 'serve')).rejects.toThrow('loopback');
});
