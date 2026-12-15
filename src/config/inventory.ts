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
  if (env.VITE_INVENTORY_MODE === 'api') return new AutoCountApiProvider(env.VITE_INVENTORY_API_BASE_URL ?? '');
  const latency = Number(env.VITE_MOCK_LATENCY_MS ?? 240);
  return new MockInventoryProvider(Number.isFinite(latency) ? Math.max(0, latency) : 240,
    () => env.VITE_MOCK_FAILURE === 'true');
}

export function defaultRefresh(env: InventoryEnvironment) {
  const seconds = Number(env.VITE_INVENTORY_REFRESH_SECONDS ?? 15);
  return Number.isFinite(seconds) && (seconds === 0 || seconds >= 5) ? seconds : 15;
}

const environment = import.meta.env.MODE === 'pages' ? {} : import.meta.env;
export const inventory = createInventoryProvider(environment);
export const refreshSeconds = defaultRefresh(environment);
