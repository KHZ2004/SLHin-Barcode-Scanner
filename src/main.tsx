import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Link, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppLayout } from './layouts/AppLayout';
import EnquiryPage from './pages/EnquiryPage';
import { Loading } from './components/Feedback';
import { inventory } from './config/inventory';
import './styles/app.css';

const ScannerPage = lazy(() => import('./pages/ScannerPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const BarcodeTestPage = lazy(() => import('./pages/BarcodeTestPage'));
const Router = import.meta.env.MODE === 'pages' ? HashRouter : BrowserRouter;
const client = new QueryClient({
  defaultOptions: {
    queries: { retry: false, gcTime: 2 * 60_000, networkMode: inventory.mode === 'mock' ? 'always' : 'online' },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <Router>
        <Suspense fallback={<main className="frame main"><Loading label="Loading page…" /></main>}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<EnquiryPage />} />
              <Route path="scanner" element={<ScannerPage />} />
              <Route path="settings" element={<SettingsPage />} />
              {inventory.mode === 'mock' && <Route path="barcode-test" element={<BarcodeTestPage />} />}
              <Route path="*" element={<div className="card empty"><h1>Page not found</h1><Link className="btn primary" to="/">Product Enquiry</Link></div>} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </QueryClientProvider>
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js')
      .catch(error => console.warn('Service worker registration failed.', error));
  });
}
