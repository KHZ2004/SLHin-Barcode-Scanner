import type { ApiResponse } from '../models/inventory';

export class InventoryError extends Error {
  constructor(readonly code: string, message: string, readonly status?: number) {
    super(message);
    this.name = 'InventoryError';
  }
}

export async function requestJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, cache: 'no-store', headers: { Accept: 'application/json' } });
  } catch {
    signal?.throwIfAborted();
    throw new InventoryError('unavailable', 'The inventory service could not be reached. Check the connection and try again.');
  }
  if (!response.ok) {
    const missing = response.status === 404;
    throw new InventoryError(missing ? 'not_found' : 'http_error',
      missing ? 'The requested inventory record or endpoint could not be found.' : 'The inventory service could not complete the request.',
      response.status);
  }
  try {
    const body = await response.json() as ApiResponse<T>;
    if (body && 'data' in body && typeof body.retrievedAt === 'string') return body.data;
    if (body && 'error' in body) throw new InventoryError(body.error.code, 'The inventory service could not complete the request.');
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof InventoryError) throw error;
  }
  throw new InventoryError('invalid_response', 'The inventory service returned an unexpected response.');
}
