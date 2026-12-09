'use client';

import { useEffect, useState } from 'react';
import { HiOutlineSun, HiOutlineMoon } from 'react-icons/hi';

export default function ThemeToggle() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    const saved = localStorage.getItem('theme') as 'dark' | 'light' | null;
    if (saved === 'dark') {
      setTheme('dark');
      document.documentElement.removeAttribute('data-theme');
    } else {
      setTheme('light');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('theme', next);
    if (next === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  };

  return (
    <button
      onClick={toggle}
      aria-label="Toggle Light/Dark Theme"
      title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
      className={`fixed bottom-5 right-5 z-50 p-3 rounded-full shadow-lg border transition-all ${
        theme === 'dark'
          ? 'border-emerald-500/30 bg-slate-900 text-emerald-400 hover:bg-slate-800'
          : 'border-slate-200 bg-white text-emerald-600 hover:bg-slate-100'
      }`}
    >
      {theme === 'dark' ? <HiOutlineSun className="w-5 h-5" /> : <HiOutlineMoon className="w-5 h-5" />}
    </button>
  );
}
