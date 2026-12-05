import React, { useEffect } from 'react';

/**
 * Bottom sheet used for every action menu and form.
 * Handles: scrim click, Escape, Android hardware back (pushState + popstate),
 * body scroll lock.
 */
export function Sheet({ open, onClose, title, desc, children, footer, labelledBy = 'rc-sheet-title' }) {
  useEffect(() => {
    if (!open) return undefined;

    let closedByPop = false;
    try {
      window.history.pushState({ __rcSheet: true }, '');
    } catch (e) {}

    const onPop = () => {
      closedByPop = true;
      onClose();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('popstate', onPop);
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      if (!closedByPop) {
        try {
          if (window.history.state && window.history.state.__rcSheet) window.history.back();
        } catch (e) {}
      }
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="rc-scrim" onClick={onClose} role="presentation">
      <div
        className="rc-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? labelledBy : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rc-sheet__grip" aria-hidden="true" />
        {title && (
          <div className="rc-sheet__title" id={labelledBy}>
            {title}
          </div>
        )}
        {desc && <div className="rc-sheet__desc">{desc}</div>}
        {children}
        {footer && <div style={{ marginTop: 14 }}>{footer}</div>}
      </div>
    </div>
  );
}
