import { StrictMode, Component } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// ─────────────────────────────────────────────────────────
// 1. DEFENSIVE STORAGE HYDRATION
//    Validate localStorage data BEFORE React mounts.
//    If corrupted → back up the bytes, then reset to a safe state.
//    (Global error overlays live in index.html — one handler only.)
// ─────────────────────────────────────────────────────────
const STORAGE_KEYS = [
  'repite_custom_decks',
  'repite_saved_custom_words',
  'repite_custom_daily_sentences',
  'repite_removed_daily_sentences',
  'repite_deleted_cards',
  'repite_deleted_decks',
  'repite_temporarily_hidden_sentences',
  'repite_local_translations_cache',
  'repite_custom_stories',
  'repite_srs_v1',
];

try {
  for (const key of STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key)
      if (raw !== null) JSON.parse(raw)
    } catch (parseErr) {
      console.warn(`Storage key "${key}" corrupted, resetting:`, parseErr)
      try { localStorage.setItem(`${key}.bak`, localStorage.getItem(key) || '') } catch (_) {}
      localStorage.removeItem(key)
    }
  }
} catch (e) {
  console.warn('localStorage not available:', e)
}

// ─────────────────────────────────────────────────────────
// 2. ERROR BOUNDARY (React render errors)
// ─────────────────────────────────────────────────────────
class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null, errorInfo: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('React crash:', error, errorInfo)
    this.setState({ errorInfo })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          color: 'var(--ink, #fff)',
          padding: '24px',
          fontSize: '13px',
          background: 'var(--bg, #131f24)',
          minHeight: '100dvh',
          overflow: 'auto',
          direction: 'rtl',
          fontFamily: 'system-ui, sans-serif'
        }}>
          <div style={{
            background: 'var(--red, #dc2626)',
            borderRadius: '16px',
            padding: '20px',
            marginBottom: '16px',
            textAlign: 'center'
          }}>
            <h2 style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>حدث خطأ غير متوقع</h2>
            <p style={{ margin: 0, opacity: 0.9, fontSize: '0.95rem' }}>
              يمكنك إعادة المحاولة، وبياناتك محفوظة على جهازك.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
            <button
              onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
              style={{ flex: 1, padding: '14px', backgroundColor: '#16a34a', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}
            >
              إعادة المحاولة
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{ flex: 1, padding: '14px', backgroundColor: '#2f7df6', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}
            >
              إعادة التشغيل
            </button>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '16px', direction: 'ltr', textAlign: 'left', fontSize: '11px' }}>
            <b>Error:</b>
            <pre style={{ margin: '8px 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{this.state.error?.toString()}</pre>
            <pre style={{ margin: '8px 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word', opacity: 0.7 }}>{this.state.error?.stack}</pre>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─────────────────────────────────────────────────────────
// 3. SAFE STARTUP
// ─────────────────────────────────────────────────────────
try {
  const root = document.getElementById('root')
  if (!root) throw new Error('Root element #root not found')

  createRoot(root).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  )
} catch (err) {
  console.error('Startup fatal:', err)
  const root = document.getElementById('root')
  if (root) {
    root.innerHTML = `
      <div style="color:white;padding:24px;background:#131f24;min-height:100dvh;font-family:system-ui;direction:rtl;text-align:center;">
        <div style="background:#dc2626;border-radius:16px;padding:24px;margin-bottom:16px;">
          <h2 style="margin:0 0 8px;">خطأ في بدء التشغيل</h2>
          <p style="opacity:0.9;">${err.message}</p>
        </div>
        <pre style="direction:ltr;text-align:left;font-size:10px;opacity:0.6;white-space:pre-wrap;">${err.stack || ''}</pre>
        <button onclick="window.location.reload()" style="margin-top:16px;padding:14px 32px;background:#2f7df6;color:white;border:none;border-radius:12px;font-weight:bold;font-size:1rem;cursor:pointer;">
          إعادة التشغيل
        </button>
      </div>`;
  }
}

