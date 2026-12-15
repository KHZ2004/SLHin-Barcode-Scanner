import type { ProductDetails, StockQuantity } from '../models/inventory';

const priceFields = ['sellingPrice', 'price2', 'price3', 'price4', 'price5', 'price6'] as const;
type SnapshotUom = Record<(typeof priceFields)[number], number | null> & {
  uom: string;
  conversionRate: number;
  barcode: string | null;
};
type SnapshotStock = { baseQuantity: number } & Record<string, string | number>;

interface AutoCountSnapshot {
  itemCode: string;
  description: string;
  itemGroup: string | null;
  itemType: string | null;
  itemBrand: string | null;
  itemCategory: string | null;
  itemClass: string | null;
  baseUom: string;
  isActive: boolean;
  uoms: SnapshotUom[];
  branchStocks: (SnapshotStock & { branchCode: string })[];
  totalStock: SnapshotStock;
  dataSource: string;
  snapshotDate: string;
}

function adaptSnapshot(source: AutoCountSnapshot): Omit<ProductDetails, 'retrievedAt'> {
  function stockQuantity(stock: SnapshotStock): StockQuantity {
    const reportedQuantities: NonNullable<StockQuantity['reportedQuantities']> = {};
    for (const { uom } of source.uoms) {
      const value = stock[uom];
      if (typeof value === 'number') reportedQuantities[uom] = String(value);
    }
    return { baseQuantity: String(stock.baseQuantity), reportedQuantities };
  }

  return {
    itemCode: source.itemCode,
    description: source.description,
    active: source.isActive,
    brand: source.itemBrand,
    imageUrl: null,
    baseUom: source.baseUom,
    classification: {
      group: source.itemGroup, type: source.itemType, brand: source.itemBrand,
      category: source.itemCategory, class: source.itemClass,
    },
    uoms: source.uoms.map(({ uom, conversionRate, barcode }) => ({
      name: uom, isBase: uom === source.baseUom, conversion: String(conversionRate),
      barcodes: barcode === null ? [] : [{ value: barcode, uom }],
    })),
    prices: source.uoms.flatMap(unit => priceFields.flatMap((field, index) => {
      const price = unit[field];
      if (price === null) return [];
      const level = index === 0
        ? { code: 'DEFAULT', name: 'Default', isDefault: true }
        : { code: field, name: 'Price ' + (index + 1), isDefault: false };
      return [{ uom: unit.uom, branchCode: null, level, amount: String(price) }];
    })),
    stock: source.branchStocks.map(stock => ({ branchCode: stock.branchCode, ...stockQuantity(stock) })),
    stockTotal: stockQuantity(source.totalStock),
    snapshot: { source: source.dataSource, date: source.snapshotDate },
  };
}

const includeSnapshots = import.meta.env.DEV && (import.meta.env.MODE === 'development' || import.meta.env.MODE === 'test');
const snapshotFiles = includeSnapshots
  ? import.meta.glob<AutoCountSnapshot>('../../local-snapshots/*.json', { eager: true, import: 'default' })
  : {};

export const snapshotProducts = Object.values(snapshotFiles).map(adaptSnapshot);
