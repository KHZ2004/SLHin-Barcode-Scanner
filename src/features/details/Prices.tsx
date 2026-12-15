import { Barcode, ChevronDown, Tags } from 'lucide-react';
import type { Branch, ProductDetails } from '../../models/inventory';
import { pricesForBranch, quantity, ringgit } from '../../utils/inventory';

export function Prices({ product, branches, branch, onBranchChange, matchedUoms }: {
  product: ProductDetails; branches: Branch[]; branch: string;
  onBranchChange: (value: string) => void; matchedUoms: string[];
}) {
  return <section className="card data-card" aria-labelledby="selling-prices">
    <div className="section-heading">
      <div className="section-icon"><Tags size={19} /></div>
      <div><h2 id="selling-prices">Selling Prices</h2><p>Configured prices by selling unit</p></div>
      <label className="section-control"><span>Price branch</span>
        <select value={branch} onChange={event => onBranchChange(event.target.value)}>
          <option value="">Company default</option>
          {branches.map(item => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
      </label>
    </div>
    {product.uoms.length ? <div className="price-list">
      <div className="price-grid column-head" aria-hidden="true"><span>UOM</span><span>Conversion</span><span>Selling Price</span><span /></div>
      {product.uoms.map(unit => {
        const prices = pricesForBranch(product.prices, unit.name, branch);
        const price = prices.find(item => item.level.isDefault);
        const matched = matchedUoms.includes(unit.name);
        return <details key={unit.name} className={matched ? 'price-row highlighted' : 'price-row'}>
          <summary className="price-grid">
            <span className="unit-label"><strong>{unit.name}</strong>{matched ? <small className="unit-badge matched">Matched</small> : unit.isBase && <small className="unit-badge">Base</small>}</span>
            <span><span className="sr-only">Conversion </span>{quantity(unit.conversion)} {product.baseUom}</span>
            <strong><span className="sr-only">Selling price </span>{price ? ringgit(price.amount, price.decimalPlaces) : '—'}</strong>
            <ChevronDown size={15} />
          </summary>
          <div className="price-extra">
            <div><Barcode size={16} /><strong>Barcodes</strong>
              {unit.barcodes.length ? unit.barcodes.map(barcode => <code key={barcode.value}>{barcode.value}</code>) : <span>None configured</span>}
            </div>
            {prices.filter(item => !item.level.isDefault).map(item =>
              <div key={item.level.code}><strong>{item.level.name}</strong><span>{ringgit(item.amount, item.decimalPlaces)}</span></div>)}
          </div>
        </details>;
      })}
    </div> : <p className="data-empty">No selling units are configured.</p>}
  </section>;
}
