import { AlertTriangle, LoaderCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function Loading({ label = 'Loading inventory…' }: { label?: string }) {
  return <div className="loading" role="status">
    <span><LoaderCircle size={16} className="spin" />{label}</span>
    {[1, 2, 3].map(row => <div className="skeleton" key={row} />)}
  </div>;
}

export function Notice({ children, action, warning = true }: {
  children: ReactNode; action?: { label: string; run: () => void }; warning?: boolean;
}) {
  return <div className={warning ? 'notice warning' : 'notice'} role={warning ? 'alert' : 'status'}>
    {warning && <AlertTriangle size={17} />}
    <div>{children}</div>
    {action && <button className="btn secondary compact" onClick={action.run}>{action.label}</button>}
  </div>;
}
