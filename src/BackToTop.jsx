import React, { useContext, useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { LanguageContext } from './i18n';
import './back-to-top.css';

export function BackToTop({ hidden = false }) {
  const lang = useContext(LanguageContext);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 480);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!visible || hidden) return null;
  const label = { ru: 'Наверх', kk: 'Жоғары', en: 'Back to top' }[lang] || 'Наверх';
  function goToTop() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
  }
  return (
    <button type="button" className="back-to-top" onClick={goToTop} title={label}>
      <ArrowUp size={18} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
