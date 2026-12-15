import { describe, expect, it } from 'vitest';
import { branches } from '../src/mocks/catalog';
import { MockInventoryProvider, searchCatalog } from '../src/providers/mock';
import { aggregate, decimal, pricesForBranch, ringgit } from '../src/utils/inventory';

const options = { page: 1, pageSize: 15, includeInactive: false, hideMarked: true };
const provider = new MockInventoryProvider(0);

describe('item 1443 snapshot included in the mock catalog', () => {
  it.each(['1443', 'BAYGON'])('includes the product in search results for %s', term => {
    expect(searchCatalog(term, options).items).toContainEqual(expect.objectContaining({
      itemCode: '1443', description: 'BAYGON COCKROACH CONTROL 570MLX24',
    }));
  });

  it.each([
    ['9555222602057', 'TIN'],
    ['249555222602057', 'PETI'],
  ])('opens item 1443 with %s matched to %s', async (barcode, uom) => {
    const matches = await provider.findProductByBarcode(barcode, options);
    expect(matches.exactBarcodeCount).toBe(1);
    expect(matches.items[0]).toMatchObject({ itemCode: '1443', matchedUoms: [uom] });
  });

  it('retains reported PETI and TIN counts and reconciles both views to 593 TIN', async () => {
    const product = await provider.getProductDetails('1443');
    const carton = product.uoms.find(unit => unit.name === 'PETI');
    expect(carton?.conversion).toBe('24');
    expect(product.stock.map(stock => stock.branchCode)).toEqual(branches.map(branch => branch.code));
    expect(product.stock.map(stock => [stock.reportedQuantities, stock.baseQuantity])).toEqual([
      [{ PETI: '12', TIN: '17' }, '305'],
      [{ PETI: '1', TIN: '11' }, '35'],
      [{ PETI: '4', TIN: '9' }, '105'],
      [{ PETI: '6', TIN: '4' }, '148'],
    ]);
    expect(product.stockTotal).toEqual({ baseQuantity: '593', reportedQuantities: { PETI: '23', TIN: '41' } });
    expect(aggregate(product.stock).toFixed()).toBe('593');
    const [peti, tin] = ['PETI', 'TIN'].map(uom => product.stock.reduce(
      (total, balance) => total.plus(balance.reportedQuantities?.[uom] ?? 0), new decimal(0),
    ));
    expect(peti.toFixed()).toBe('23');
    expect(tin.toFixed()).toBe('41');
    expect(peti.times(carton!.conversion).plus(tin).toFixed()).toBe('593');
  });

  it('uses the supplied prices and preserves unavailable classification fields', async () => {
    const product = await provider.getProductDetails('1443');
    expect(product.snapshot).toEqual({ source: 'AutoCount 2.2 Snapshot', date: '2026-12-15' });
    expect(product.classification).toEqual({
      group: 'PEST CON', type: 'CARTEL DISTR', brand: null, category: null, class: null,
    });
    expect(pricesForBranch(product.prices, 'TIN', 'DM').map(price => ringgit(price.amount)))
      .toEqual(['RM 16.30', 'RM 16.30', 'RM 16.30']);
    expect(pricesForBranch(product.prices, 'PETI', 'DM').map(price => ringgit(price.amount)))
      .toEqual(['RM 378.00', 'RM 378.00', 'RM 378.00']);
  });
});
