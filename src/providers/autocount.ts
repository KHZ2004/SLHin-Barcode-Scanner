import type {
  Branch, BranchStockBalance, ConnectionStatus, InventoryProvider,
  ProductDetails, SearchOptions, SearchPage, SellingPrice,
} from '../models/inventory';
import { InventoryError, requestJson } from './transport';

export class AutoCountApiProvider implements InventoryProvider {
  readonly mode = 'api';
  private readonly baseUrl: string;

  constructor(baseUrl: string, readonly dataMode: 'mock' | 'autocount' = 'mock') {
    this.baseUrl = baseUrl.trim().replace(/\/+$/, '');
  }

  private get<T>(path: string, params: Record<string, string> = {}, signal?: AbortSignal) {
    if (this.dataMode === 'autocount') {
      return Promise.reject<T>(new InventoryError('integration_unavailable', 'AutoCount integration is pending verified database mappings.'));
    }
    const query = new URLSearchParams(params).toString();
    return requestJson<T>(this.baseUrl + '/api' + path + (query ? '?' + query : ''), signal);
  }

  private searchParams(options: SearchOptions) {
    return {
      includeInactive: String(options.includeInactive), hideMarked: String(options.hideMarked),
      page: String(options.page), pageSize: String(options.pageSize),
    };
  }

  searchProducts(term: string, options: SearchOptions, signal?: AbortSignal) {
    return this.get<SearchPage>('/products/search', { q: term.trim(), ...this.searchParams(options) }, signal);
  }

  findProductByBarcode(barcode: string, options: SearchOptions, signal?: AbortSignal) {
    return this.get<SearchPage>('/products/by-barcode', { barcode: barcode.trim(), ...this.searchParams(options) }, signal);
  }

  getProductDetails(itemCode: string, signal?: AbortSignal) {
    return this.get<ProductDetails>('/products/details', { itemCode }, signal);
  }

  async getProductClassifications(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).classification;
  }

  async getProductUoms(itemCode: string, signal?: AbortSignal) {
    return (await this.getProductDetails(itemCode, signal)).uoms;
  }

  getSellingPrices(itemCode: string, signal?: AbortSignal) {
    return this.get<SellingPrice[]>('/products/prices', { itemCode }, signal);
  }

  getBranchStockBalances(itemCode: string, signal?: AbortSignal) {
    return this.get<BranchStockBalance[]>('/products/stock', { itemCode }, signal);
  }

  getBranches(signal?: AbortSignal) {
    return this.get<Branch[]>('/branches', {}, signal);
  }

  async checkConnectionStatus(signal?: AbortSignal) {
    const status = await this.get<ConnectionStatus>('/health', {}, signal);
    if (status.dataMode !== this.dataMode) {
      throw new InventoryError('mode_mismatch', 'The backend data mode does not match the configured frontend mode.');
    }
    return status;
  }
}
