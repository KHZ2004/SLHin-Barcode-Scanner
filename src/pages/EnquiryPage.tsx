import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CircleAlert, PackageSearch, ScanBarcode, Search, Wifi, X } from 'lucide-react';
import { inventory, inventoryModeLabel } from '../config/inventory';
import { usePreferences } from '../hooks/settings';
import { useOnline } from '../hooks/useOnline';
import { Loading, Notice } from '../components/Feedback';
import { Details } from '../features/details/Details';
import { SearchResults } from '../features/enquiry/SearchResults';
import { useInventorySearch } from '../features/enquiry/useInventorySearch';
import type { ProductSearchResult } from '../models/inventory';

export default function EnquiryPage() {
  const [params] = useSearchParams();
  const location = useLocation();
  return <Enquiry key={location.key} scanned={params.get('barcode')?.trim() ?? ''} requestKey={location.key} />;
}

function Enquiry({ scanned, requestKey }: { scanned: string; requestKey: string }) {
  const { preferences } = usePreferences();
  const online = useOnline();
  const canFetch = online || inventory.mode === 'mock';
  const health = useQuery({
    queryKey: ['health'], queryFn: ({ signal }) => inventory.checkConnectionStatus(signal),
    enabled: canFetch, refetchInterval: 30_000, staleTime: 10_000,
  });
  const branchesQuery = useQuery({
    queryKey: ['branches'], queryFn: ({ signal }) => inventory.getBranches(signal),
    enabled: canFetch, staleTime: 60_000,
  });
  const search = useInventorySearch(scanned, online, requestKey);
  const [selection, select] = useState<{ term: string; item: ProductSearchResult; revision: number }>();
  const input = useRef<HTMLInputElement>(null);
  const detailPanel = useRef<HTMLDivElement>(null);
  const result = search.query.data;
  const exactBarcode = !search.pending && result?.exactBarcodeCount === 1
    ? result.items.find(item => item.match === 'barcode') : undefined;
  const exactCode = !search.pending && result?.exactBarcodeCount === 0
    ? result.items.find(item => item.match === 'item-code') : undefined;
  const manual = selection?.term === search.term ? selection : undefined;
  const picked = manual?.item ?? exactBarcode ?? exactCode;
  const itemCode = picked?.itemCode ?? (search.browse ? 'DEMO001' : '');
  const barcode = picked?.match === 'barcode' ? search.term : '';
  const details = useQuery({
    queryKey: ['details', itemCode, requestKey, search.term, manual?.revision ?? 0],
    queryFn: ({ signal }) => inventory.getProductDetails(itemCode, signal),
    enabled: Boolean(itemCode) && canFetch,
    refetchInterval: preferences.refresh > 0 ? preferences.refresh * 1000 : false,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
  });

  function open(item: ProductSearchResult) {
    select(previous => ({ term: search.term, item, revision: (previous?.revision ?? 0) + 1 }));
    if (window.matchMedia('(max-width: 800px)').matches) {
      requestAnimationFrame(() => detailPanel.current?.scrollIntoView({ block: 'start' }));
    }
  }

  function edit(value: string) {
    if (value.trim() !== search.term) select(undefined);
    search.edit(value);
  }

  function refresh() {
    void details.refetch({ cancelRefetch: false });
    if (branchesQuery.isError) void branchesQuery.refetch({ cancelRefetch: false });
    if (health.isError || health.data?.connected === false) void health.refetch({ cancelRefetch: false });
  }

  const failed = !canFetch || health.isError || health.data?.connected === false;
  const branches = [...(branchesQuery.data ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);

  return <>
    <div className="page-heading">
      <div><h1>Product Enquiry</h1><p>Look up selling prices and stock across your branches.</p></div>
      <span className={'connection' + (failed ? ' failed' : '')} role="status">
        {failed ? <CircleAlert size={16} /> : <Wifi size={16} />}
        {!canFetch ? 'Offline' : failed ? 'Connection unavailable' : health.isPending ? 'Checking connection' :
          inventory.mode === 'mock' ? 'Mock inventory ready' : inventoryModeLabel + ' connected'}
      </span>
    </div>
    <form className="card search-card" onSubmit={event => { event.preventDefault(); search.submit(); }}>
      <label htmlFor="product-query">Find a product</label>
      <div className="search-controls">
        <div className="search-field">
          <Search size={21} aria-hidden="true" />
          <input ref={input} id="product-query" placeholder="Search product name, item code or barcode"
            autoComplete="off" autoCapitalize="none" spellCheck={false} value={search.input}
            onChange={event => edit(event.target.value)} />
          {search.input && <button type="button" className="icon-button" aria-label="Clear search"
            onClick={() => { edit(''); input.current?.focus(); }}><X size={18} /></button>}
        </div>
        <button className="btn secondary search-submit" type="submit">Search</button>
        <Link className="btn primary scan-button" to="/scanner" aria-label="Open barcode scanner"><ScanBarcode size={21} /><span>Scan Barcode</span></Link>
      </div>
    </form>
    {failed && <Notice action={canFetch ? { label: 'Retry connection', run: () => void health.refetch() } : undefined}>
      {canFetch ? 'The inventory connection is unavailable.' : 'Live inventory cannot be retrieved while offline.'}
    </Notice>}
    {scanned && scanned === search.term && !barcode && <div className="scan-result-bar">
      <span>Scanned <code>{scanned}</code></span><Link to="/scanner" className="btn secondary compact"><ScanBarcode size={16} />Scan Again</Link>
    </div>}
    <div className="enquiry-grid">
      <SearchResults search={search} open={open} selected={itemCode} offline={!canFetch} barcode={Boolean(scanned && scanned === search.term)} />
      <div className={itemCode ? 'detail-panel has-selection' : 'detail-panel'} ref={detailPanel} aria-label="Product details">
        {branchesQuery.isError && <Notice action={{ label: 'Retry', run: () => void branchesQuery.refetch() }}>
          The branch list could not be refreshed. Branch balances may be incomplete.
        </Notice>}
        {details.data ? <Details key={details.data.itemCode} product={details.data} branches={branches}
          barcode={barcode} matchedUoms={picked?.matchedUoms ?? []} stale={failed || details.isError || branchesQuery.isError}
          fetching={details.isFetching} online={canFetch} refresh={refresh} /> :
          !itemCode ? <div className="card empty detail-empty"><PackageSearch size={34} />
            <strong>Select a product</strong><p>Choose a result to see selling prices and branch balances.</p></div> :
          !canFetch ? <Notice>Product details are unavailable while offline.</Notice> :
          details.isError ? <Notice action={{ label: 'Retry', run: refresh }}>Product details could not be retrieved.</Notice> :
          <div className="card"><Loading label="Loading product details…" /></div>}
      </div>
    </div>
  </>;
}
