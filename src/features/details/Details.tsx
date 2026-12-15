import { useState } from 'react';
import { Barcode, Clock3, Package, RefreshCw, ScanBarcode } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Branch, ProductClassification, ProductDetails } from '../../models/inventory';
import { Notice } from '../../components/Feedback';
import { retrievalTime } from '../../utils/inventory';
import { Prices } from './Prices';
import { Stock } from './Stock';

const classifications: [keyof ProductClassification, string][] = [
  ['group', 'Item Group'], ['type', 'Item Type'], ['brand', 'Item Brand'], ['category', 'Item Category'], ['class', 'Item Class'],
];

const snapshotDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

export function Details({ product, branches, barcode, matchedUoms, stale, fetching, online, refresh }: {
  product: ProductDetails; branches: Branch[]; barcode: string; matchedUoms: string[];
  stale: boolean; fetching: boolean; online: boolean; refresh: () => void;
}) {
  const [branch, setBranch] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  return <>
    {stale && <Notice action={online ? { label: 'Retry', run: refresh } : undefined}>
      Showing stale inventory. The latest data could not be retrieved.
    </Notice>}
    <section className="card product-card" aria-labelledby="product-title">
      <div className="product-top">
        <div className="product-icon">
          {product.imageUrl && !imageFailed ?
            <img src={product.imageUrl} alt="" onError={() => setImageFailed(true)} /> : <Package size={29} />}
        </div>
        <div className="product-heading">
          <div className="product-code">{product.itemCode} <span className={product.active ? 'badge active' : 'badge inactive'}>{product.active ? 'Active' : 'Inactive'}</span></div>
          <h2 id="product-title">{product.description}</h2>
          {barcode && <div className="barcode-value"><Barcode size={16} /> <span>Barcode</span> <code>{barcode}</code></div>}
        </div>
        <button type="button" className="btn secondary compact refresh" onClick={refresh} disabled={fetching || !online}>
          <RefreshCw size={15} className={fetching ? 'spin' : ''} />{fetching ? 'Refreshing' : 'Refresh'}
        </button>
      </div>
      {(!product.active || /^XXXXX/i.test(product.description)) && <Notice>
        {!product.active ? 'This product is marked inactive.' : 'This product has an XXXXX description marker.'}
      </Notice>}
      <dl className="classification">
        {classifications.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{product.classification[key] || '—'}</dd></div>)}
      </dl>
      <div className="retrieval"><Clock3 size={15} />
        {product.snapshot ? <span>{product.snapshot.source} · <time dateTime={product.snapshot.date}>
          {snapshotDateFormat.format(new Date(product.snapshot.date))}
        </time></span> : <span>Retrieved <time dateTime={product.retrievedAt}>{retrievalTime(product.retrievedAt)}</time></span>}
        {barcode && <Link className="btn secondary compact" to="/scanner"><ScanBarcode size={16} />Scan Again</Link>}
      </div>
    </section>
    <Prices product={product} branches={branches} branch={branch} onBranchChange={setBranch} matchedUoms={matchedUoms} />
    <Stock product={product} branches={branches} />
  </>;
}
