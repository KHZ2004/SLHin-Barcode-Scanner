import { Settings2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { inventory, inventoryModeLabel } from '../config/inventory';
import { snapshotProducts } from '../mocks/snapshots';
import { usePreferences } from '../hooks/settings';

export default function SettingsPage() {
  const { preferences, update } = usePreferences();
  const intervals = [...new Set([0, 5, 10, 15, 30, 60, preferences.refresh])].sort((a, b) => a - b);
  return <div className="narrow">
    <div className="page-heading"><div><h1>Settings</h1><p>Manage search filters and stock refresh on this browser.</p></div></div>
    <section className="card settings-card" aria-labelledby="preferences">
      <div className="section-heading"><div className="section-icon"><Settings2 size={19} /></div><h2 id="preferences">Inventory preferences</h2></div>
      <label className="setting-row">
        <span><strong>Include inactive products</strong><small>Show inactive products in regular keyword searches.</small></span>
        <input type="checkbox" checked={preferences.includeInactive}
          onChange={event => update({ ...preferences, includeInactive: event.target.checked })} />
      </label>
      <label className="setting-row">
        <span><strong>Hide items marked XXXXX</strong><small>Filter descriptions that start with XXXXX. Exact codes and barcodes can still find them.</small></span>
        <input type="checkbox" checked={preferences.hideMarked}
          onChange={event => update({ ...preferences, hideMarked: event.target.checked })} />
      </label>
      <label className="setting-row">
        <span><strong>Automatic refresh</strong><small>Update open product details while the app is visible.</small></span>
        <select value={preferences.refresh} onChange={event => update({ ...preferences, refresh: Number(event.target.value) })}>
          {intervals.map(seconds => <option key={seconds} value={seconds}>{seconds === 0 ? 'Off' : 'Every ' + seconds + ' seconds'}</option>)}
        </select>
      </label>
    </section>
    <section className="card settings-card">
      <h2>Data source</h2>
      <p>{inventory.mode === 'mock'
        ? snapshotProducts.length ? 'Local inventory includes fictional samples and dated AutoCount snapshots.'
          : 'Mock inventory uses fictional stock, prices, and item codes.'
        : inventoryModeLabel + ' configured for this installation.'}</p>
      {inventory.mode === 'mock' && <Link to="/barcode-test" className="back-link">Printable barcode test labels</Link>}
    </section>
  </div>;
}
