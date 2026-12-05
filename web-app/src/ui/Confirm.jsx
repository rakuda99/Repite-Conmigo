import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Sheet } from './Sheet';

const ConfirmCtx = createContext(null);

/**
 * Promise-based confirmation sheet.
 *   const ok = await confirm({ title, body, danger: true, confirmLabel: 'حذف' });
 */
export function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (opts = {}) =>
      new Promise((resolve) => {
        resolver.current = resolve;
        setReq({
          title: opts.title || 'تأكيد',
          body: opts.body || '',
          danger: Boolean(opts.danger),
          confirmLabel: opts.confirmLabel || 'تأكيد',
          cancelLabel: opts.cancelLabel || 'إلغاء',
        });
      }),
    []
  );

  const settle = useCallback((value) => {
    setReq(null);
    const r = resolver.current;
    resolver.current = null;
    if (r) r(value);
  }, []);

  const api = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmCtx.Provider value={api}>
      {children}
      <Sheet open={!!req} onClose={() => settle(false)} title={req?.title} desc={req?.body}>
        <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
          <button
            type="button"
            className={`rc-btn rc-btn--block ${req?.danger ? 'rc-btn--danger' : 'rc-btn--primary'}`}
            onClick={() => settle(true)}
          >
            {req?.confirmLabel}
          </button>
          <button type="button" className="rc-btn rc-btn--ghost rc-btn--block" onClick={() => settle(false)}>
            {req?.cancelLabel}
          </button>
        </div>
      </Sheet>
    </ConfirmCtx.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmCtx);
  return ctx ? ctx.confirm : async () => false;
}
