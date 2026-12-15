import { ChevronLeft, ChevronRight, Package, Search } from 'lucide-react';
import type { ProductSearchResult } from '../../models/inventory';
import { Loading, Notice } from '../../components/Feedback';
import type { useInventorySearch } from './useInventorySearch';

export function SearchResults({ search, open, selected, offline, barcode }: {
  search: ReturnType<typeof useInventorySearch>; open: (item: ProductSearchResult) => void;
  selected?: string; offline: boolean; barcode: boolean;
}) {
  const { query, browse, pending, term, page, setPage } = search;
  const data = query.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return <section className="card results" aria-labelledby="results-heading">
    <div className="results-header">
      <h2 id="results-heading">{browse ? 'Sample products' : 'Search results'}</h2>
      {data && !pending && <span>{data.total} {data.total === 1 ? 'item' : 'items'}</span>}
    </div>
    {offline ? <Notice>Search is unavailable while offline.</Notice> :
      query.isError ? <Notice action={{ label: 'Retry', run: () => void query.refetch() }}>
        Product search is unavailable. Try again.
      </Notice> :
      pending || (query.isPending && (term || browse)) ? <Loading label="Searching products…" /> :
      data?.items.length ? <>
        {data.exactBarcodeCount > 1 && <Notice>This barcode matches multiple products. Select the correct item.</Notice>}
        <ul className="result-list">
          {data.items.map(item => <li key={item.itemCode}>
            <button className="result-item" aria-pressed={selected === item.itemCode} onClick={() => open(item)}>
              <span className="result-icon"><Package size={18} /></span>
              <span className="result-text"><strong>{item.description}</strong>
                <small>{[item.itemCode, item.brand, item.baseUom].filter(Boolean).join(' · ')}</small>
                {!item.active && <span className="badge inactive">Inactive</span>}
              </span>
              <ChevronRight size={15} className="result-arrow" />
            </button>
          </li>)}
        </ul>
        {totalPages > 1 && <div className="pagination" aria-label="Search pages">
          <button type="button" className="icon-button" aria-label="Previous results" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={18} /></button>
          <span>Page {page} of {totalPages}</span>
          <button type="button" className="icon-button" aria-label="Next results" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><ChevronRight size={18} /></button>
        </div>}
      </> : <div className="empty">
        <Search size={24} />
        <strong>{term ? barcode ? 'Barcode not found' : 'No matching products' : 'Start a product search'}</strong>
        <p>{term ? 'Try a different product name, item code, or barcode.' : 'Enter a product name or code, or open the scanner.'}</p>
      </div>}
  </section>;
}
