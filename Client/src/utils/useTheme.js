import { useState, useEffect } from 'react';

export function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('pulse_theme');
    return saved !== 'light'; // default dark
  });

  useEffect(() => {
    if (dark) {
      document.body.classList.remove('light');
      localStorage.setItem('pulse_theme', 'dark');
    } else {
      document.body.classList.add('light');
      localStorage.setItem('pulse_theme', 'light');
    }
  }, [dark]);

  const toggle = () => setDark(v => !v);
  return { dark, toggle };
}
