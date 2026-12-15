import { useState } from 'react';
import { AlertTriangle, Warehouse } from 'lucide-react';
import type { Branch, ProductDetails } from '../../models/inventory';
import { aggregate, decimal, equivalent, packaging, quantity, validConversion } from '../../utils/inventory';

function Balance({ value, places }: { value: string | null; places?: number }) {
  if (value === null) return <span className="muted">—<span className="sr-only">Unavailable</span></span>;
  const number = new decimal(value);
  const smallEquivalent = places !== undefined && !number.isZero() && number.abs().lt('0.005');
  return <span className={number.isNegative() && !number.isZero() ? 'negative' : number.isZero() ? 'muted' : ''}>
    {number.lt(0) && <AlertTriangle size={13} aria-label="Negative stock" />}
    {smallEquivalent ? quantity(number, number.decimalPlaces()) : quantity(number, places)}
  </span>;
}

function ReportedStock({ product, branches }: { product: ProductDetails; branches: Branch[] }) {
  const balances = new Map(product.stock.map(balance => [balance.branchCode, balance]));
  return <section className="card data-card" aria-labelledby="stock-balance">
    <div className="section-heading">
      <div className="section-icon"><Warehouse size={19} /></div>
      <div><h2 id="stock-balance">Stock Balance</h2><p>Reported branch balances and company total</p></div>
    </div>
    <table className="stock-table">
      <thead><tr><th scope="col">Branch</th>
        {product.uoms.map(unit => <th key={unit.name} scope="col">{unit.name}</th>)}
        <th scope="col">Total {product.baseUom}</th>
      </tr></thead>
      <tbody>
        {branches.map(({ code, name }) => {
          const balance = balances.get(code);
          return <tr key={code}>
            <th scope="row"><span className="branch-code">{code}</span><span>{name}</span></th>
            {product.uoms.map(unit => <td key={unit.name}><Balance value={balance?.reportedQuantities?.[unit.name] ?? null} /></td>)}
            <td><Balance value={balance?.baseQuantity ?? null} /></td>
          </tr>;
        })}
      </tbody>
      <tfoot><tr><th scope="row">Company total</th>
        {product.uoms.map(unit => <td key={unit.name}><Balance value={product.stockTotal?.reportedQuantities?.[unit.name] ?? null} /></td>)}
        <td><Balance value={product.stockTotal?.baseQuantity ?? null} /></td>
      </tr></tfoot>
    </table>
    <p className="table-note">UOM columns show the quantities in the snapshot. Total {product.baseUom} includes stock in all units.</p>
  </section>;
}

export function Stock({ product, branches }: { product: ProductDetails; branches: Branch[] }) {
  const choices = product.uoms.filter(unit => !unit.isBase && validConversion(unit.conversion));
  const [chosen, setChosen] = useState<string>();
  const unit = chosen === '' ? undefined : choices.find(item => item.name === chosen) ?? choices.at(-1);
  const balances = new Map(product.stock.map(balance => [balance.branchCode, balance.baseQuantity]));
  const complete = branches.length > 0 && branches.every(branch => balances.has(branch.code));
  const total = complete ? aggregate(branches.map(branch => ({
    branchCode: branch.code, baseQuantity: balances.get(branch.code) ?? '0',
  }))).toFixed() : null;
  const rows = branches.map(branch => ({ ...branch, value: balances.get(branch.code) ?? null }));

  if (product.snapshot) return <ReportedStock product={product} branches={branches} />;

  return <section className="card data-card" aria-labelledby="stock-balance">
    <div className="section-heading">
      <div className="section-icon"><Warehouse size={19} /></div>
      <div><h2 id="stock-balance">Stock Balance</h2><p>Branch balances and company total</p></div>
      {choices.length > 0 && <label className="section-control"><span>View equivalent in</span>
        <select value={unit?.name ?? ''} onChange={event => setChosen(event.target.value)}>
          <option value="">Base UOM only</option>
          {choices.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
        </select>
      </label>}
    </div>
    {rows.length ? <>
      <table className="stock-table">
        <thead><tr><th scope="col">Branch</th>{unit && <th scope="col">{unit.name} equivalent</th>}<th scope="col">Total {product.baseUom}</th></tr></thead>
        <tbody>
          {rows.map(({ code, name, value }) => {
            const breakdown = unit && value !== null ? packaging(value, unit, product.baseUom) : null;
            return <tr key={code}>
              <th scope="row"><span className="branch-code">{code}</span><span>{name}</span></th>
              {unit && <td><Balance value={value === null ? null : equivalent(value, unit).toFixed()} places={2} />
                {breakdown && <small className="breakdown">{breakdown}</small>}</td>}
              <td><Balance value={value} /></td>
            </tr>;
          })}
        </tbody>
        <tfoot><tr><th scope="row">Company total</th>
          {unit && <td><Balance value={total === null ? null : equivalent(total, unit).toFixed()} places={2} /></td>}
          <td><Balance value={total} /></td>
        </tr></tfoot>
      </table>
      {unit && <p className="table-note">Equivalents and packaging breakdowns are calculated from total {product.baseUom}.</p>}
      {!complete && <p className="table-note">Company total is unavailable until every branch balance is available.</p>}
    </> : <p className="data-empty">Branch balances are unavailable.</p>}
  </section>;
}
