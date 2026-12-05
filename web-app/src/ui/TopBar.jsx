import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';

/** Sticky, blurred page header. RTL-aware back arrow. */
export function TopBar({ title, sub, onBack, action, borderOnScroll = true, center = false }) {
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    if (!borderOnScroll) return undefined;
    const onScroll = () => setStuck(window.scrollY > 2);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [borderOnScroll]);

  return (
    <header className={`rc-topbar${stuck ? ' is-stuck' : ''}`}>
      <div className="rc-topbar__inner">
        {onBack && (
          <button type="button" className="rc-iconbtn" onClick={onBack} aria-label="رجوع">
            <ArrowRight size={22} />
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0, textAlign: center && !onBack ? 'center' : 'right' }}>
          <div className="rc-topbar__title">{title}</div>
          {sub && <div className="rc-topbar__sub">{sub}</div>}
        </div>
        {action}
      </div>
    </header>
  );
}
