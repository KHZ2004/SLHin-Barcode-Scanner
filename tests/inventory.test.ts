import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInventoryProvider, defaultRefresh } from '../src/config/inventory';
import { gtin, products } from '../src/mocks/catalog';
import { barcodeTestFixtures } from '../src/mocks/barcodeTestFixtures';
import type { SearchOptions } from '../src/models/inventory';
import { AutoCountApiProvider } from '../src/providers/autocount';
import { MockInventoryProvider, searchCatalog } from '../src/providers/mock';
import { aggregate, equivalent, packaging, pricesForBranch, quantity, ringgit } from '../src/utils/inventory';

const options: SearchOptions = { page: 1, pageSize: 15, includeInactive: false, hideMarked: true };
const sugar = products[0];
const carton = sugar.uoms[2];

afterEach(() => vi.unstubAllGlobals());

describe('inventory search', () => {
  it.each(barcodeTestFixtures)('maps the printable $format barcode to $itemCode $uom', fixture => {
    const result = searchCatalog(fixture.value, options, true);
    expect(result.exactBarcodeCount).toBe(1);
    expect(result.items[0]).toMatchObject({ itemCode: fixture.itemCode, matchedUoms: [fixture.uom] });
  });

  it('matches multiple description keywords irrespective of case and order', () => {
    expect(searchCatalog('  pRaI guLa ', options).items.map(item => item.itemCode)).toEqual(['DEMO001']);
  });

  it('prioritizes an exact item code and supports partial codes', () => {
    expect(searchCatalog(' demo001 ', options).items[0].match).toBe('item-code');
    expect(searchCatalog('DEMO00', options).total).toBe(9);
  });

  it('matches exact barcode strings, preserving leading zeros', () => {
    const barcode = sugar.uoms[0].barcodes.find(item => item.value.startsWith('0'))!.value;
    expect(searchCatalog(' ' + barcode + ' ', options, true).items[0]).toMatchObject({
      itemCode: 'DEMO001', match: 'barcode', matchedUoms: ['PCS'],
    });
    expect(searchCatalog(barcode.slice(1), options, true).total).toBe(0);
  });

  it('locates the matching UOM and supports multiple barcodes for it', () => {
    for (const barcode of carton.barcodes) {
      expect(searchCatalog(barcode.value, options, true).items[0].matchedUoms).toEqual(['CTN']);
    }
  });

  it('returns multiple results and paginates without losing the total', () => {
    expect(searchCatalog('mineral water', { ...options, pageSize: 1 })).toMatchObject({ total: 2, items: [expect.anything()] });
    expect(searchCatalog('mineral water', { ...options, page: 2, pageSize: 1 }).items[0].itemCode).toBe('DEMO003');
  });

  it('counts duplicate barcode matches across pages', () => {
    const result = searchCatalog(gtin('200290000060'), { ...options, pageSize: 1 }, true);
    expect(result).toMatchObject({ exactBarcodeCount: 2, total: 2 });
    expect(result.items).toHaveLength(1);
  });

  it('filters inactive and XXXXX products independently, with exact lookup exceptions', () => {
    expect(searchCatalog('sardin', options).total).toBe(0);
    expect(searchCatalog('sardin', { ...options, includeInactive: true }).total).toBe(1);
    expect(searchCatalog('sirap', options).total).toBe(0);
    expect(searchCatalog('sirap', { ...options, hideMarked: false }).total).toBe(1);
    expect(searchCatalog('teh wangi', { ...options, includeInactive: true }).total).toBe(0);
    expect(searchCatalog('DEMO017', options).items[0].active).toBe(false);
    expect(searchCatalog(products[16].uoms[0].barcodes[0].value, options, true).items[0].active).toBe(false);
  });

  it('cancels an outdated request and handles already-aborted signals', async () => {
    const provider = new MockInventoryProvider(30);
    const controller = new AbortController();
    const earlier = provider.searchProducts('gula', options, controller.signal);
    const later = provider.searchProducts('maggi', options);
    controller.abort();
    await expect(earlier).rejects.toMatchObject({ name: 'AbortError' });
    await expect(later).resolves.toMatchObject({ items: [{ itemCode: 'DEMO002' }] });
    await expect(provider.searchProducts('gula', options, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('stock and prices', () => {
  it('totals base stock once and converts with the configured rate', () => {
    expect(aggregate(sugar.stock).toFixed()).toBe('8412');
    expect(equivalent(aggregate(sugar.stock), carton).toFixed(2)).toBe('350.50');
    expect(packaging('1452', carton, sugar.baseUom)).toBe('60 CTN + 12 PCS');
  });

  it('preserves fractions and negative quantities in calculations and display', () => {
    const weighted = products[13];
    expect(aggregate(weighted.stock).toFixed()).toBe('128.25');
    expect(quantity('81.375')).toBe('81.375');
    expect(equivalent('-12.5', carton).toFixed(4)).toBe('-0.5208');
    expect(packaging('-24.25', carton, sugar.baseUom)).toBe('−(1 CTN + 0.25 PCS)');
  });

  it('formats Ringgit prices with grouping and configured precision', () => {
    expect(ringgit('1250')).toBe('RM 1,250.00');
    expect(ringgit('2.567', 3)).toBe('RM 2.567');
    expect(ringgit('0')).toBe('RM 0.00');
  });

  it('merges branch overrides and additional configured levels', () => {
    expect(pricesForBranch(sugar.prices, 'CTN', 'PH').map(item => item.amount)).toEqual(['64.50', '62.00']);
    expect(pricesForBranch(sugar.prices, 'CTN', 'TJ').map(item => item.amount)).toEqual(['65.00', '62.00']);
  });
});

describe('data access', () => {
  it('defaults to mock and switches only using the configured provider', async () => {
    expect(createInventoryProvider({})).toBeInstanceOf(MockInventoryProvider);
    expect(createInventoryProvider({ VITE_INVENTORY_MODE: 'api' })).toBeInstanceOf(AutoCountApiProvider);
    expect(defaultRefresh({})).toBe(15);
    expect(defaultRefresh({ VITE_INVENTORY_REFRESH_SECONDS: '0' })).toBe(0);
    await expect(createInventoryProvider({ VITE_MOCK_FAILURE: 'true', VITE_MOCK_LATENCY_MS: '0' })
      .checkConnectionStatus()).rejects.toMatchObject({ code: 'unavailable' });
  });

  it('encodes item codes and barcodes and uses a fresh GET', async () => {
    const fetch = vi.fn(async () => Response.json({ data: {}, retrievedAt: '2026-01-01T00:00:00Z' }));
    vi.stubGlobal('fetch', fetch);
    const provider = new AutoCountApiProvider('https://inventory.test/');
    await provider.getProductDetails('AB +/ & 00?');
    await provider.findProductByBarcode('0000&+', options);
    expect(fetch).toHaveBeenNthCalledWith(1,
      'https://inventory.test/api/products/details?itemCode=AB+%2B%2F+%26+00%3F', expect.objectContaining({ cache: 'no-store' }));
    const [url] = fetch.mock.calls[1] as unknown as [string];
    expect(new URL(url).searchParams.get('barcode')).toBe('0000&+');
  });

  it('surfaces HTTP and network errors without falling back to mock inventory', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response('<html>'));
    vi.stubGlobal('fetch', fetch);
    const provider = new AutoCountApiProvider('');
    await expect(provider.getBranches()).rejects.toMatchObject({ code: 'http_error', status: 503 });
    await expect(provider.getBranches()).rejects.toMatchObject({ code: 'unavailable' });
    await expect(provider.getBranches()).rejects.toMatchObject({ code: 'invalid_response' });
  });
});
