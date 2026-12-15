import { createContext, useContext } from 'react';
import { refreshSeconds } from '../config/inventory';

export interface Preferences { includeInactive: boolean; hideMarked: boolean; refresh: number }
export const defaults: Preferences = { includeInactive: false, hideMarked: true, refresh: refreshSeconds };
export const settingsKey = 'slh-stock-preferences';

export function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(settingsKey) ?? '{}') as Partial<Preferences>;
    return {
      includeInactive: typeof saved.includeInactive === 'boolean' ? saved.includeInactive : defaults.includeInactive,
      hideMarked: typeof saved.hideMarked === 'boolean' ? saved.hideMarked : defaults.hideMarked,
      refresh: typeof saved.refresh === 'number' && Number.isFinite(saved.refresh) &&
        (saved.refresh === 0 || saved.refresh >= 5) ? saved.refresh : defaults.refresh,
    };
  } catch {
    return defaults;
  }
}

export const PreferencesContext = createContext({ preferences: defaults, update: (_next: Preferences) => {
  void _next;
} });
export const usePreferences = () => useContext(PreferencesContext);
