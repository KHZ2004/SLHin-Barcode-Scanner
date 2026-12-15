import Decimal from 'decimal.js';
import type { BranchStockBalance, ProductUom, SellingPrice } from '../models/inventory';

export const decimal = Decimal.clone({ precision: 40 });
const grouped = (text: string) => text.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const show = (text: string) => text.split('.').map((part, index) => index === 0 ? grouped(part) : part).join('.');
export const quantity = (value: string | Decimal, places?: number) => show(new decimal(value).toFixed(places));
export const ringgit = (value: string, places = 2) => 'RM ' + quantity(value, places);
export const aggregate = (balances: BranchStockBalance[]) =>
  balances.reduce((total, balance) => total.plus(balance.baseQuantity), new decimal(0));
export const equivalent = (base: string | Decimal, unit: ProductUom) => new decimal(base).div(unit.conversion);
export const validConversion = (value: string) => {
  const rate = new decimal(value);
  return rate.isFinite() && rate.gt(0);
};

export function packaging(base: string, unit: ProductUom, baseUom: string) {
  const unsigned = new decimal(base).abs();
  const rate = new decimal(unit.conversion);
  const count = unsigned.divToInt(rate);
  if (count.isZero()) return null;
  const rest = unsigned.mod(rate);
  const label = quantity(count) + ' ' + unit.name + (rest.isZero() ? '' : ' + ' + quantity(rest) + ' ' + baseUom);
  return new decimal(base).lt(0) ? '−(' + label + ')' : label;
}

export function pricesForBranch(prices: SellingPrice[], uom: string, branch: string) {
  const levels = new Map<string, SellingPrice>();
  for (const price of prices) {
    if (price.uom === uom && price.branchCode === null) levels.set(price.level.code, price);
  }
  for (const price of prices) {
    if (price.uom === uom && price.branchCode === branch) levels.set(price.level.code, price);
  }
  return [...levels.values()].sort((left, right) => Number(right.level.isDefault) - Number(left.level.isDefault));
}

const timeFormat = new Intl.DateTimeFormat('en-MY', {
  dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kuala_Lumpur',
});
export const retrievalTime = (iso: string) => timeFormat.format(new Date(iso)) + ' MYT';
