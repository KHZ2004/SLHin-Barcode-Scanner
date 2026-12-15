import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ScanBarcode, Search, Settings, FlaskConical } from 'lucide-react';
import { inventory } from '../config/inventory';
import { snapshotProducts } from '../mocks/snapshots';
import { PreferencesContext, readPreferences, settingsKey } from '../hooks/settings';

const navigation = [
  { to: '/', label: 'Product Enquiry', icon: Search },
  { to: '/scanner', label: 'Barcode Scanner', icon: ScanBarcode },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const [preferences, update] = useState(readPreferences);
  useEffect(() => {
    try { localStorage.setItem(settingsKey, JSON.stringify(preferences)); } catch { /* Session state still works. */ }
  }, [preferences]);

  return <PreferencesContext.Provider value={{ preferences, update }}>
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault();
      document.getElementById('main')?.focus();
    }}>Skip to content</a>
    <header className="topbar">
      <div className="frame topbar-inner">
        <NavLink className="brand" to="/" aria-label="SLH Smart Stock home">
          <span className="brand-mark" aria-hidden="true">SLH</span>
          <span><strong>SLH Smart Stock</strong><small>S.L.HIN ENTERPRISE SDN. BHD.</small></span>
        </NavLink>
        <nav aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon }) =>
            <NavLink key={to} to={to} end={to === '/'}><Icon size={17} /><span>{label}</span></NavLink>)}
        </nav>
        {inventory.mode === 'mock' && <span className="mode"><FlaskConical size={15} /> Mock mode</span>}
      </div>
    </header>
    <main className="frame main" id="main" tabIndex={-1}><Outlet /></main>
    <footer className="frame footer"><span>SLH Smart Stock</span><span>{inventory.mode === 'mock'
      ? snapshotProducts.length ? 'Fictional samples and dated AutoCount snapshots' : 'Sample inventory · Fictional stock and prices'
      : 'Inventory enquiry'}</span></footer>
  </PreferencesContext.Provider>;
}
