// Which optional sections appear. Savings and Loans show in the bottom bar (on by default);
// Stock (inventaire) shows as a card on the home page (off by default).
// Saved on the phone so the choice survives restarts.
import { useEffect, useState } from 'react';

export type NavModule = 'savings' | 'loans' | 'stock';
const KEY = (m: NavModule) => `nuse_nav_${m}`;
const EVENT = 'nuse-nav-prefs';
const DEFAULT_OFF: NavModule[] = ['stock'];

export function getModuleEnabled(m: NavModule): boolean {
  const v = localStorage.getItem(KEY(m));
  if (v === null) return !DEFAULT_OFF.includes(m);
  return v !== 'off';
}

export function setModuleEnabled(m: NavModule, on: boolean) {
  localStorage.setItem(KEY(m), on ? 'on' : 'off');
  window.dispatchEvent(new Event(EVENT));
}

export function useNavModules() {
  const read = () => ({ savings: getModuleEnabled('savings'), loans: getModuleEnabled('loans'), stock: getModuleEnabled('stock') });
  const [state, setState] = useState(read);
  useEffect(() => {
    const on = () => setState(read());
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
  }, []);
  return state;
}
