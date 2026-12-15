export type DecimalText = string;
export interface Branch { code: string; name: string; displayOrder: number }
export interface ProductClassification {
  group: string | null;
  type: string | null;
  brand: string | null;
  category: string | null;
  class: string | null;
}
export interface Product {
  itemCode: string;
  description: string;
  active: boolean;
  brand: string | null;
  imageUrl: string | null;
  baseUom: string;
}
export interface ProductBarcode { value: string; uom: string }
export interface ProductUom { name: string; isBase: boolean; conversion: DecimalText; barcodes: ProductBarcode[] }
export interface PriceLevel { code: string; name: string; isDefault: boolean }
export interface SellingPrice {
  uom: string;
  branchCode: string | null;
  level: PriceLevel;
  amount: DecimalText;
  decimalPlaces?: number;
}
export interface StockQuantity {
  baseQuantity: DecimalText;
  reportedQuantities?: Partial<Record<string, DecimalText>>;
  equivalentQuantities?: Partial<Record<string, DecimalText>>;
}
export interface BranchStockBalance extends StockQuantity { branchCode: string }
export interface ProductSnapshot { source: string; date: string }
export interface ProductDetails extends Product {
  classification: ProductClassification;
  uoms: ProductUom[];
  prices: SellingPrice[];
  stock: BranchStockBalance[];
  stockTotal?: StockQuantity;
  snapshot?: ProductSnapshot;
  retrievedAt: string;
}
export type MatchKind = 'barcode' | 'item-code' | 'keyword';
export interface ProductSearchResult extends Product { match: MatchKind; matchedUoms: string[] }
export interface SearchPage { items: ProductSearchResult[]; total: number; page: number; pageSize: number; exactBarcodeCount: number }
export interface SearchOptions { includeInactive: boolean; hideMarked: boolean; page: number; pageSize: number }
export interface ConnectionStatus {
  connected: boolean;
  checkedAt: string;
  source: 'mock' | 'api';
  dataMode?: 'mock' | 'autocount';
  provider?: string;
}
export type ApiResponse<T> = { data: T; retrievedAt: string } | { error: { code: string; message: string } };
export interface InventoryProvider {
  readonly mode: 'mock' | 'api';
  searchProducts(term: string, options: SearchOptions, signal?: AbortSignal): Promise<SearchPage>;
  findProductByBarcode(barcode: string, options: SearchOptions, signal?: AbortSignal): Promise<SearchPage>;
  getProductDetails(itemCode: string, signal?: AbortSignal): Promise<ProductDetails>;
  getProductClassifications(itemCode: string, signal?: AbortSignal): Promise<ProductClassification>;
  getProductUoms(itemCode: string, signal?: AbortSignal): Promise<ProductUom[]>;
  getSellingPrices(itemCode: string, signal?: AbortSignal): Promise<SellingPrice[]>;
  getBranchStockBalances(itemCode: string, signal?: AbortSignal): Promise<BranchStockBalance[]>;
  getBranches(signal?: AbortSignal): Promise<Branch[]>;
  checkConnectionStatus(signal?: AbortSignal): Promise<ConnectionStatus>;
}
