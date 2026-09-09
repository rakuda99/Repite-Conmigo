import React, { useState } from 'react';
import { Moon, Volume2, Trash2, Bell, Shield, ChevronLeft, Cloud, LogOut, RotateCcw, Wrench, Search } from 'lucide-react';
import { useSync } from '../logic/useSync';
import { unhideAllTemporarilyHidden } from '../logic/storage';
import { WordDuplicatesModal } from '../components/WordDuplicatesModal';

export const SettingsPage = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [volume, setVolume] = useState(80);
  const [notifications, setNotifications] = useState(true);
  const [defaultMode, setDefaultMode] = useState(() => {
    return localStorage.getItem('repite_default_mode') || 'es-ar';
  });
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('repite_gemini_api_key') || '';
  });
  const [showDuplicatesModal, setShowDuplicatesModal] = useState(false);

  const { user, syncStatus, lastSync, login, loginAnonymously, logout, resetPassword, forceSync } = useSync();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingAnon, setLoadingAnon] = useState(false);

  const handleQuickAnonSync = async () => {
    setLoadingAnon(true);
    try {
      await loginAnonymously();
      alert('تم تفعيل المزامنة السحابية بنجاح! حسابك وجهازك متصلان بالسحابة ولن تحتاج لتسجيل الدخول ثانية ☁️✨');
    } catch (e) {
      alert('تعذر التفعيل: ' + e.message);
    } finally {
      setLoadingAnon(false);
    }
  };

  const handleLogin = async () => {
    if (!email.trim()) {
      alert('الرجاء إدخال البريد الإلكتروني أولاً.');
      return;
    }
    if (!password.trim()) {
      alert('الرجاء إدخال كلمة المرور في الخانة الثانية (6 خانات أو أكثر).');
      return;
    }
    try {
      await login(email.trim(), password);
      setEmail('');
      setPassword('');
      alert('تم تسجيل الدخول والمزامنة بنجاح! ☁️');
    } catch (e) {
      alert('حدث خطأ في تسجيل الدخول: ' + e.message);
    }
  };

  const handleResetPassword = async () => {
    if (!email.trim()) {
      alert('يرجى كتابة بريدك الإلكتروني في الخانة أولاً، ثم الضغط على هذا الزر لإرسال رابط إعادة تعيين كلمة المرور.');
      return;
    }
    try {
      await resetPassword(email.trim());
      alert(`تم إرسال رابط إعادة تعيين كلمة المرور إلى: ${email.trim()}\nيرجى تفقد بريدك الإلكتروني (وصندوق الرسائل غير المرغوب فيها Spam) لتعيين كلمة مرور جديدة ثم الدخول بها.`);
    } catch (e) {
      alert('تعذر إرسال الرابط: ' + (e.message || e));
    }
  };

  const handleApiKeyChange = (e) => {
    const val = e.target.value;
    setApiKey(val);
    localStorage.setItem('repite_gemini_api_key', val);
  };

  const handleModeChange = (newMode) => {
    setDefaultMode(newMode);
    localStorage.setItem('repite_default_mode', newMode);
  };

  const handleResetData = () => {
    if (window.confirm('هل أنت متأكد من مسح جميع بيانات التطبيق (المجموعات المخصصة، المفضلة، الإحصائيات)؟ لا يمكن التراجع عن هذا الإجراء.')) {
      localStorage.removeItem('repite_custom_decks');
      localStorage.removeItem('repite_favorites');
      localStorage.removeItem('repite_default_mode');
      alert('تم مسح جميع البيانات بنجاح. سيتم إعادة تحميل التطبيق.');
      window.location.reload();
    }
  };

  return (
    <div style={{ flex: 1, backgroundColor: 'var(--background)', color: 'var(--text-main)', padding: '24px 16px', paddingBottom: '100px' }} dir="rtl">
      <h2 style={{ textAlign: 'center', marginBottom: '32px', fontSize: '1.75rem' }}>الإعدادات</h2>

      <div className="card" style={{ padding: '0', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Moon size={24} color="#1cb0f6" />
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>الوضع الليلي</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={darkMode} onChange={() => setDarkMode(!darkMode)} />
            <span className="slider round"></span>
          </label>
        </div>

        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>طريقة الدراسة الافتراضية</span>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => handleModeChange('es-ar')}
              style={{ flex: 1, padding: '12px', borderRadius: '8px', border: defaultMode === 'es-ar' ? '2px solid #58cc02' : '2px solid var(--border)', backgroundColor: defaultMode === 'es-ar' ? 'rgba(88, 204, 2, 0.1)' : 'transparent', color: 'var(--text-main)', cursor: 'pointer', fontWeight: 'bold' }}
            >
              إسباني ➔ عربي
            </button>
            <button 
              onClick={() => handleModeChange('ar-es')}
              style={{ flex: 1, padding: '12px', borderRadius: '8px', border: defaultMode === 'ar-es' ? '2px solid #58cc02' : '2px solid var(--border)', backgroundColor: defaultMode === 'ar-es' ? 'rgba(88, 204, 2, 0.1)' : 'transparent', color: 'var(--text-main)', cursor: 'pointer', fontWeight: 'bold' }}
            >
              عربي ➔ إسباني
            </button>
          </div>
        </div>

        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
            <Cloud size={24} color="#ce82ff" />
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>المزامنة السحابية والحساب</span>
          </div>
          
          {!user ? (
            <div>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', marginBottom: '14px', lineHeight: 1.6 }}>
                يتم تسجيل الدخول <strong>لمرة واحدة فقط</strong> ويبقى حسابك ومجموعاتك محفوظة سحابياً للأبد حتى عند إغلاق التطبيق وإعادة فتحه.
              </p>

              <button 
                onClick={handleQuickAnonSync}
                disabled={loadingAnon}
                style={{ 
                  width: '100%', 
                  padding: '14px', 
                  borderRadius: '10px', 
                  border: 'none', 
                  backgroundColor: '#10b981', 
                  color: 'white', 
                  cursor: 'pointer', 
                  fontWeight: 'bold',
                  fontSize: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                  boxShadow: '0 4px 12px rgba(16, 185, 129, 0.25)'
                }}
              >
                ⚡ {loadingAnon ? 'جاري التفعيل السريع...' : 'تفعيل المزامنة السحابية الدائمة (بنقرة واحدة بدون كلمة مرور)'}
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '14px 0', color: 'var(--text-muted)' }}>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
                <span style={{ fontSize: '0.85rem' }}>أو دخول ببريدك الإلكتروني للمزامنة مع أجهزة أخرى</span>
                <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border)' }}></div>
              </div>

              <input 
                type="email" 
                placeholder="البريد الإلكتروني" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '2px solid var(--border)', backgroundColor: 'var(--background)', color: 'var(--text-main)', marginBottom: '12px', direction: 'ltr' }}
              />
              <input 
                type="password" 
                placeholder="كلمة المرور" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '2px solid var(--border)', backgroundColor: 'var(--background)', color: 'var(--text-main)', marginBottom: '12px', direction: 'ltr' }}
              />
              <button 
                onClick={handleLogin}
                style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', backgroundColor: '#ce82ff', color: 'white', cursor: 'pointer', fontWeight: 'bold' }}
              >
                دخول / تسجيل حساب جديد
              </button>
              <div style={{ textAlign: 'center', marginTop: '12px' }}>
                <button 
                  type="button"
                  onClick={handleResetPassword}
                  style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                >
                  نسيت كلمة المرور لهذا الحساب؟ (إعادة تعيين 🔑)
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ fontSize: '1.2rem' }}>✅</span>
                <p style={{ fontSize: '1rem', color: 'var(--text-main)', margin: 0 }}>
                  الحساب المتصل: <strong>{user.email || 'سحابة دائمة ومفعلة (Guest)'}</strong>
                </p>
              </div>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                الحالة: {syncStatus} {lastSync && `(آخر مزامنة: ${lastSync.toLocaleTimeString()})`}
              </p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={forceSync}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '2px solid #ce82ff', backgroundColor: 'rgba(206, 130, 255, 0.1)', color: '#ce82ff', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  مزامنة الآن
                </button>
                <button 
                  onClick={logout}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '2px solid var(--danger)', backgroundColor: 'rgba(255, 75, 75, 0.1)', color: 'var(--danger)', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                >
                  <LogOut size={20} /> خروج
                </button>
              </div>
            </div>
          )}
        </div>

        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>مفتاح Groq API المجاني</span>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            لإضافة أفعال وجمل مخصصة باستخدام الذكاء الاصطناعي، يرجى الحصول على مفتاح API مجاني تماماً من موقع <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" style={{color: '#1cb0f6', textDecoration: 'underline'}}>Groq</a>.
          </p>
          <input 
            type="password" 
            placeholder="gsk_..." 
            value={apiKey}
            onChange={handleApiKeyChange}
            style={{ 
              width: '100%', 
              padding: '12px', 
              borderRadius: '8px', 
              border: '2px solid var(--border)',
              backgroundColor: 'var(--background)',
              color: 'var(--text-main)',
              fontSize: '1rem',
              direction: 'ltr'
            }}
          />
        </div>

        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Bell size={24} color="#ff9600" />
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>الإشعارات والتذكير</span>
          </div>
          <label className="switch">
            <input type="checkbox" checked={notifications} onChange={() => setNotifications(!notifications)} />
            <span className="slider round"></span>
          </label>
        </div>

        <div style={{ padding: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
            <Volume2 size={24} color="#58cc02" />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: '1.1rem', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>مستوى الصوت</span>
              <input 
                type="range" 
                min="0" max="100" 
                value={volume} 
                onChange={(e) => setVolume(e.target.value)} 
                style={{ width: '100%', direction: 'ltr' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Maintenance & Tools Card */}
      <div className="card" style={{ padding: '0', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', backgroundColor: 'rgba(245, 158, 11, 0.08)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Wrench size={22} color="#f59e0b" />
          <span style={{ fontSize: '1.1rem', fontWeight: 'bold', color: '#f59e0b' }}>أدوات الصيانة وإدارة الكلمات</span>
        </div>

        <div 
          onClick={() => setShowDuplicatesModal(true)}
          style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', backgroundColor: 'rgba(245, 158, 11, 0.04)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ padding: '8px', borderRadius: '10px', backgroundColor: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
              <Search size={22} />
            </div>
            <div>
              <span style={{ fontSize: '1.1rem', fontWeight: 'bold', display: 'block' }}>فحص وصيانة الكلمات المكررة 🔍</span>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>البحث في مجموعات الكلمات عن المكرر وتحديد ما ترغب بحذفه</span>
            </div>
          </div>
          <ChevronLeft size={24} color="#f59e0b" />
        </div>

        <div 
          onClick={() => {
            const count = unhideAllTemporarilyHidden();
            if (count > 0) {
              alert(`تم استعادة ${count} كلمة مخفية للمراجعة بنجاح! 🔄`);
            } else {
              alert('لا توجد كلمات مخفية حالياً.');
            }
          }}
          style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', backgroundColor: 'rgba(2, 132, 199, 0.08)', color: '#0284c7' }}
        >
          <RotateCcw size={24} color="#0284c7" />
          <span style={{ fontSize: '1.05rem', fontWeight: 'bold' }}>استعادة الكلمات المخفية مؤقتاً (تم حفظها) 💤</span>
        </div>
      </div>

      <div className="card" style={{ padding: '0', overflow: 'hidden', marginBottom: '24px' }}>
        <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Shield size={24} color="#ce82ff" />
            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>الخصوصية والشروط</span>
          </div>
          <ChevronLeft size={24} color="var(--text-muted)" />
        </div>

        <div 
          onClick={handleResetData}
          style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', backgroundColor: 'var(--danger)', color: 'white' }}
        >
          <Trash2 size={24} color="white" />
          <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>مسح جميع البيانات</span>
        </div>
      </div>

      <WordDuplicatesModal 
        isOpen={showDuplicatesModal} 
        onClose={() => setShowDuplicatesModal(false)} 
      />

      <style>{`
        .switch {
          position: relative;
          display: inline-block;
          width: 50px;
          height: 28px;
        }
        .switch input {
          opacity: 0;
          width: 0;
          height: 0;
        }
        .slider {
          position: absolute;
          cursor: pointer;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-color: var(--border);
          transition: .4s;
        }
        .slider:before {
          position: absolute;
          content: "";
          height: 20px;
          width: 20px;
          left: 4px;
          bottom: 4px;
          background-color: white;
          transition: .4s;
        }
        input:checked + .slider {
          background-color: #58cc02;
        }
        input:checked + .slider:before {
          transform: translateX(22px);
        }
        .slider.round {
          border-radius: 34px;
        }
        .slider.round:before {
          border-radius: 50%;
        }
      `}</style>
    </div>
  );
};
