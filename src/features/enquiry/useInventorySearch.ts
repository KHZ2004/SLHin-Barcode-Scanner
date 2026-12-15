import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { inventory } from '../../config/inventory';
import { usePreferences } from '../../hooks/settings';

export function useInventorySearch(scanned: string, online: boolean, requestKey: string) {
  const { preferences } = usePreferences();
  const [input, setInput] = useState(scanned);
  const [submitted, setSubmitted] = useState(scanned);
  const [page, setPage] = useState(1);
  const term = input.trim();
  const pending = term !== submitted;
  const browse = !term && inventory.mode === 'mock';
  const barcodeOnly = Boolean(scanned && scanned === term);
  const options = { includeInactive: preferences.includeInactive, hideMarked: preferences.hideMarked, page, pageSize: browse ? 6 : 15 };

  useEffect(() => {
    if (!pending || !term) return;
    const timer = window.setTimeout(() => setSubmitted(term), 400);
    return () => window.clearTimeout(timer);
  }, [pending, term]);

  const query = useQuery({
    queryKey: ['search', requestKey, pending ? null : term, page, barcodeOnly, options.includeInactive, options.hideMarked, browse],
    queryFn: ({ signal }) => barcodeOnly
      ? inventory.findProductByBarcode(term, options, signal)
      : inventory.searchProducts(browse ? 'DEMO' : term, options, signal),
    enabled: !pending && (Boolean(term) || browse) && (online || inventory.mode === 'mock'),
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  function edit(value: string) {
    if (value.trim() !== term) setPage(1);
    if (!value.trim()) setSubmitted('');
    setInput(value);
  }

  function submit() {
    if (!term) return;
    if (pending) setSubmitted(term);
    else if (online || inventory.mode === 'mock') void query.refetch({ cancelRefetch: false });
  }

  return { input, term, edit, submit, browse, query, pending, page, setPage };
}
