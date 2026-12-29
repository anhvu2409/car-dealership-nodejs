import { useState } from 'react';
import './display.css';

export const english = localStorage.getItem('tpv.language') === 'en';
export const tr = (vi, en) => (english ? en : vi);
document.documentElement.lang = english ? 'en' : 'vi';
const theme = localStorage.getItem('tpv.theme') === 'dark' ? 'dark' : 'light';
function apply(value) {
  document.documentElement.dataset.bsTheme = value;
  document.documentElement.style.colorScheme = value;
}
apply(theme);
export default function Display() {
  const [dark, set] = useState(document.documentElement.dataset.bsTheme === 'dark');
  function change() {
    const next = dark ? 'light' : 'dark';
    apply(next);
    localStorage.setItem('tpv.theme', next);
    set(!dark);
  }
  function language() {
    localStorage.setItem('tpv.language', english ? 'vi' : 'en');
    window.location.reload();
  }
  const hint = dark ? tr('Chế độ sáng', 'Light mode') : tr('Chế độ tối', 'Dark mode');
  return (
    <div className="tpv-display">
      <button type="button" title={hint} aria-label={hint} aria-pressed={dark} onClick={change}>
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {dark ? (
            <>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
            </>
          ) : (
            <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />
          )}
        </svg>
      </button>
      <button
        type="button"
        onClick={language}
        aria-label={english ? 'Tiếng Việt' : 'English'}
        title={english ? 'Tiếng Việt' : 'English'}
      >
        {english ? 'VI' : 'EN'}
      </button>
    </div>
  );
}
