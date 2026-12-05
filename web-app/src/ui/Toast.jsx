import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastCtx = createContext(null);

const vibrate = (ms = 8) => {
  try {
    if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms);
  } catch (e) {}
};

/**
 * Non-blocking feedback. Also installs a `window.alert` shim so the ~84 legacy
 * call sites stop showing blocking WebView dialogs without editing each file.
 */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const seq = useRef(0);

  const show = useCallback((message, opts = {}) => {
    const text = typeof message === 'string' ? message : String(message ?? '');
    if (!text.trim()) return;
    const type = typeof opts === 'string' ? opts : opts.type || 'info';
    const ms = (typeof opts === 'object' && opts.ms) || (type === 'error' ? 4200 : 3000);
    const id = (seq.current += 1);
    setItems((prev) => [...prev.slice(-2), { id, text, type }]);
    if (type === 'error') vibrate(16);
    else vibrate(6);
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, ms);
  }, []);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* window.alert shim */
  useEffect(() => {
    if (window.__rcAlertShim) return undefined;
    const original = window.alert;
    window.__rcAlertShim = true;
    window.alert = (msg) => {
      try {
        show(msg);
      } catch (e) {
        try {
          original.call(window, msg);
        } catch (_) {}
      }
    };
    return () => {
      window.alert = original;
      window.__rcAlertShim = false;
    };
  }, [show]);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="rc-toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`rc-toast${t.type === 'success' ? ' rc-toast--success' : t.type === 'error' ? ' rc-toast--error' : ''}`}
            onClick={() => dismiss(t.id)}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

const noop = { show: () => {}, dismiss: () => {} };

export function useToast() {
  return useContext(ToastCtx) || noop;
}
