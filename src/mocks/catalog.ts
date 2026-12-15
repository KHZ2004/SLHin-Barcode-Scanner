import type { Branch, ProductDetails } from '../models/inventory';
import { barcodeTestFixtures, gtin } from './barcodeTestFixtures';
import { snapshotProducts } from './snapshots';

export { gtin } from './barcodeTestFixtures';

export const branches: Branch[] = [
  { code: 'DM', name: 'Demit', displayOrder: 1 },
  { code: 'PH', name: 'Pasir Hor', displayOrder: 2 },
  { code: 'WB', name: 'Wakaf Bharu', displayOrder: 3 },
  { code: 'TJ', name: 'Tunjong', displayOrder: 4 },
];

type Unit = [name: string, conversion: string, price: string];
type Sample = [
  description: string, brand: string | null, group: string, itemClass: string | null,
  units: Unit[], quantities: [string, string, string, string], active?: boolean,
];

const samples: Sample[] = [
  ['Gula Prai 1KG X 24', 'Prai', 'Gula', 'Sugar', [['PCS','1','3.00'],['PACK','6','17.00'],['CTN','24','65.00']], ['2880','1920','1452','2160']],
  ['Maggi Tomyam Pack 5 × 80G', 'Maggi', 'Mi segera', 'Instant noodles', [['PACK','1','5.90'],['CTN','12','66.00']], ['148','72','-3','0']],
  ['Spritzer Mineral Water 1.5L', 'Spritzer', 'Minuman', 'Mineral water', [['BTL','1','2.25'],['CTN','12','24.50']], ['316','48','0','122']],
  ['Gold Coin Krimer Manis 500G', 'Gold Coin', 'Tenusu', 'Creamer', [['TIN','1','3.40'],['CTN','48','145.00']], ['0','96','31','89']],
  ['Kimball Spaghetti 400G', 'Kimball', 'Pasta', 'Dried pasta', [['PKT','1','3.70'],['CTN','20','69.00']], ['80','120','33','18']],
  ['Cactus Mineral Water 500ML', 'Cactus', 'Minuman', 'Mineral water', [['BTL','1','1.15'],['CTN','24','19.90']], ['507','125','44','231']],
  ['Nabati Wafer Cheese 145G', 'Nabati', 'Snek', 'Wafers', [['PKT','1','4.20'],['BOX','6','23.00'],['CTN','30','108.00']], ['126','91','24','78']],
  ['Hup Seng Cream Crackers 428G', 'Hup Seng', 'Biskut', 'Crackers', [['PKT','1','6.20'],['CTN','12','69.90']], ['63','48','30','16']],
  ['Prego Pasta Sauce Traditional 300G', 'Prego', 'Sos', 'Pasta sauce', [['BTL','1','7.80'],['CTN','12','88.00']], ['0','15','30','21']],
  ["Yeo’s Chrysanthemum Tea 250ML", 'Yeo’s', 'Minuman', 'Boxed drinks', [['PCS','1','1.40'],['PACK','6','7.85'],['CTN','24','28.80']], ['280','124','44','0']],
  ['Daia Detergent Floral 2.3KG', 'Daia', 'Pencuci', 'Laundry', [['BAG','1','13.50'],['CTN','6','75.50']], ['21','-2','42','14']],
  ['Kopiko Coffee Candy 150G', 'Kopiko', 'Gula-gula', 'Candy', [['PKT','1','4.10'],['CTN','24','90.40']], ['81','5','0','49']],
  ['Tepung Gandum Cap Sauh 1KG', 'Cap Sauh', 'Tepung', 'Flour', [['PKT','1','3.15'],['BAG','10','29.00']], ['106','44','62','53']],
  ['Beras Putih Timbang', null, 'Beras', null, [['KG','1','4.25'],['BAG','25','100.00']], ['81.375','0.125','-2.5','49.25']],
  ['Garam Halus 500G', null, 'Garam', null, [['PKT','1','1.00']], ['110','40','0','14']],
  ['XXXXX Teh Wangi 100G', null, 'Minuman', 'Tea', [['PKT','1','3.00']], ['0','0','0','0'], false],
  ['Sardin Sos Tomato 155G', null, 'Makanan tin', 'Sardines', [['TIN','1','3.90'],['CTN','50','175.00']], ['64','14','-1','0'], false],
  ['XXXXX Sirap Ros 1L', null, 'Minuman', null, [['BTL','1','5.50']], ['13','0','0','0']],
];

const fictionalProducts: Omit<ProductDetails, 'retrievedAt'>[] = samples.map(
  ([description, brand, group, itemClass, units, quantities, active = true], index) => {
    const id = String(index + 1).padStart(3, '0');
    const itemCode = 'DEMO' + id;
    const level = { code: 'DEFAULT', name: 'Default', isDefault: true };
    return {
      itemCode, description, active, brand, imageUrl: null, baseUom: units[0][0],
      classification: { group, brand, type: index === 10 ? 'Household' : 'Grocery', category: index === 14 ? null : 'Wholesale', class: itemClass },
      uoms: units.map(([name, conversion], unitIndex) => ({
        name, conversion, isBase: unitIndex === 0,
        barcodes: [...new Set([
          gtin('20029000' + id + unitIndex),
          ...(index === 0 && unitIndex === 0 ? [gtin('02900001001')] : []),
          ...(index === 4 && unitIndex === 0 ? [gtin('200290000060')] : []),
          ...barcodeTestFixtures.filter(label => label.itemCode === itemCode && label.uom === name).map(label => label.value),
        ])].map(value => ({ value, uom: name })),
      })),
      prices: [
        ...units.map(([uom, , amount]) => ({ uom, amount, branchCode: null, level })),
        ...(index === 0 ? [
          { uom: 'CTN', amount: '64.50', branchCode: 'PH', level },
          { uom: 'CTN', amount: '62.00', branchCode: null, level: { code: 'BULK', name: 'Bulk', isDefault: false } },
        ] : []),
      ],
      stock: branches.map((branch, branchIndex) => ({ branchCode: branch.code, baseQuantity: quantities[branchIndex] })),
    };
  },
);

export const products = [...fictionalProducts, ...snapshotProducts];
