// Which optional sections (Savings, Loans) appear in the bottom bar.
// Saved on the phone so the choice survives restarts.
import { useEffect, useState } from 'react';

export type NavModule = 'savings' | 'loans';
const KEY = (m: NavModule) => `nuse_nav_${m}`;
const EVENT = 'nuse-nav-prefs';

export function getModuleEnabled(m: NavModule): boolean {
  return localStorage.getItem(KEY(m)) !== 'off';
}

export function setModuleEnabled(m: NavModule, on: boolean) {
  localStorage.setItem(KEY(m), on ? 'on' : 'off');
  window.dispatchEvent(new Event(EVENT));
}

export function useNavModules() {
  const read = () => ({ savings: getModuleEnabled('savings'), loans: getModuleEnabled('loans') });
  const [state, setState] = useState(read);
  useEffect(() => {
    const on = () => setState(read());
    window.addEventListener(EVENT, on);
    window.addEventListener('storage', on);
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener('storage', on); };
  }, []);
  return state;
}
