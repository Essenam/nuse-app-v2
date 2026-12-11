import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getTalkBack, setTalkBack, talk, welcomeOnce, spokenNumber } from '@/lib/talkBack';

const spoken: string[] = [];

beforeEach(() => {
  spoken.length = 0;
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('nuse_lang', 'fr');
  class Utt { text: string; lang = ''; rate = 1; voice: unknown = null; constructor(t: string) { this.text = t; } }
  vi.stubGlobal('SpeechSynthesisUtterance', Utt);
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    value: { speak: (u: Utt) => spoken.push(u.text), cancel: () => {}, getVoices: () => [] },
  });
});

describe('talkBack', () => {
  it('is on by default for a signed-in user and can be switched off', () => {
    expect(getTalkBack('u1')).toBe(true);
    setTalkBack('u1', false);
    expect(getTalkBack('u1')).toBe(false);
    expect(getTalkBack(undefined)).toBe(false);
  });

  it('says the amount of a sale in plain digits', () => {
    talk('u1', 'talkSale', { amount: spokenNumber(17500) });
    expect(spoken).toEqual(['Vente enregistrée : 17500 francs. Bravo !']);
  });

  it('stays silent when switched off', () => {
    setTalkBack('u1', false);
    talk('u1', 'talkSale', { amount: '100' });
    expect(spoken).toEqual([]);
  });

  it('welcomes only once per day', () => {
    welcomeOnce('u1', 'Chantal Amah', 0, false);
    welcomeOnce('u1', 'Chantal Amah', 0, false);
    expect(spoken).toHaveLength(1);
    expect(spoken[0]).toContain('Bonjour Chantal,');
  });
});
