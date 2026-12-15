import type { InventoryProvider, ProductSearchResult, SearchOptions, SearchPage } from '../models/inventory';
import { branches, products } from '../mocks/catalog';
import { InventoryError } from './transport';

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal?.throwIfAborted();
    const abort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', abort, { once: true });
  });
}

const matchOrder = { barcode: 0, 'item-code': 1, keyword: 2 };

export function searchCatalog(value: string, options: SearchOptions, barcodeOnly = false): SearchPage {
  const term = value.trim();
  const normalized = term.toUpperCase();
  const words = normalized.split(/\s+/);
  const items: ProductSearchResult[] = [];
  if (term) {
    for (const product of products) {
      const { itemCode, description, active, brand, imageUrl, baseUom, uoms } = product;
      const matchedUoms = uoms.filter(unit => unit.barcodes.some(barcode => barcode.value === term)).map(unit => unit.name);
      const exactCode = itemCode.toUpperCase() === normalized;
      const match = matchedUoms.length ? 'barcode' : exactCode ? 'item-code' : 'keyword';
      if (barcodeOnly && match !== 'barcode') continue;
      if (match === 'keyword') {
        if ((!active && !options.includeInactive) || (options.hideMarked && /^XXXXX/i.test(description))) continue;
        if (!words.every(word => itemCode.toUpperCase().includes(word) || description.toUpperCase().includes(word))) continue;
      }
      items.push({ itemCode, description, active, brand, imageUrl, baseUom, matchedUoms, match });
    }
  }
  const codeMatches = items.every(item => item.itemCode.toUpperCase().includes(normalized));
  items.sort((a, b) => matchOrder[a.match] - matchOrder[b.match] || Number(b.active) - Number(a.active) ||
    (codeMatches ? a.itemCode.localeCompare(b.itemCode) : a.description.localeCompare(b.description, 'en-MY')));
  const page = Math.max(1, options.page);
  const pageSize = Math.max(1, Math.min(50, options.pageSize));
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize), total: items.length, page, pageSize,
    exactBarcodeCount: items.filter(item => item.match === 'barcode').length,
  };
}

export class MockInventoryProvider implements InventoryProvider {
  readonly mode = 'mock';

  constructor(private readonly latency = 240, private readonly unavailable = () => false) {}

  private async request(signal?: AbortSignal) {
    await wait(this.latency, signal);
    if (this.unavailable()) throw new InventoryError('unavailable', 'Mock inventory is temporarily unavailable.');
  }

  async searchProducts(term: string, options: SearchOptions, signal?: AbortSignal) {
    await this.request(signal);
    return searchCatalog(term, options);
  }

  async findProductByBarcode(barcode: string, options: SearchOptions, signal?: AbortSignal) {
    await this.request(signal);
    return searchCatalog(barcode, options, true);
  }

  async getProductDetails(itemCode: string, signal?: AbortSignal) {
    await this.request(signal);
    const product = products.find(item => item.itemCode.toUpperCase() === itemCode.trim().toUpperCase());
    if (!product) throw new InventoryError('not_found', 'This product is unavailable.');
    return { ...structuredClone(product), retrievedAt: new Date().toISOString() };
  }

  async getProductClassifications(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).classification;
  }

  async getProductUoms(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).uoms;
  }

  async getSellingPrices(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).prices;
  }

  async getBranchStockBalances(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).stock;
  }

  async getBranches(signal?: AbortSignal) {
    await this.request(signal);
    return structuredClone(branches);
  }

  async checkConnectionStatus(signal?: AbortSignal) {
    await this.request(signal);
    return { connected: true, checkedAt: new Date().toISOString(), source: this.mode } as const;
  }
}
