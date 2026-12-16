import type { InventoryProvider } from '../models/inventory';
import { AutoCountApiProvider } from '../providers/autocount';
import { MockInventoryProvider } from '../providers/mock';

export interface InventoryEnvironment {
  VITE_INVENTORY_MODE?: string;
  VITE_INVENTORY_API_BASE_URL?: string;
  VITE_INVENTORY_REFRESH_SECONDS?: string;
  VITE_MOCK_LATENCY_MS?: string;
  VITE_MOCK_FAILURE?: string;
}

export function createInventoryProvider(env: InventoryEnvironment): InventoryProvider {
  const mode = env.VITE_INVENTORY_MODE ?? 'mock';
  if (mode === 'api' || mode === 'api-mock' || mode === 'autocount') {
    return new AutoCountApiProvider(env.VITE_INVENTORY_API_BASE_URL ?? '', mode === 'autocount' ? 'autocount' : 'mock');
  }
  if (mode !== 'mock') throw new Error('Unknown inventory mode. Use mock, api-mock, or autocount.');
  const latency = Number(env.VITE_MOCK_LATENCY_MS ?? 240);
  return new MockInventoryProvider(Number.isFinite(latency) ? Math.max(0, latency) : 240,
    () => env.VITE_MOCK_FAILURE === 'true');
}

export function defaultRefresh(env: InventoryEnvironment) {
  const seconds = Number(env.VITE_INVENTORY_REFRESH_SECONDS ?? 15);
  return Number.isFinite(seconds) && (seconds === 0 || seconds >= 5) ? seconds : 15;
}

// The application uses the same published catalog and defaults in every build.
const environment: InventoryEnvironment = {};
export const inventory = createInventoryProvider(environment);
export const refreshSeconds = defaultRefresh(environment);
export const inventoryModeLabel = inventory.mode === 'mock' ? 'Frontend mock'
  : inventory instanceof AutoCountApiProvider && inventory.dataMode === 'autocount' ? 'AutoCount API' : 'Backend mock';
