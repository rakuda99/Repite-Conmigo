import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  List,
  BarChart3,
  Settings as SettingsIcon,
  Cloud,
  Download,
  ChevronLeft,
  UserCircle2,
  Info,
  Database,
  Sparkles,
  Map as MapIcon,
  Film,
} from 'lucide-react';
import { TopBar } from '../ui/TopBar';
import { useSync } from '../logic/useSync';

const Row = ({ icon, tone = 'brand', title, sub, onClick, danger = false }) => (
  <button type="button" className={`rc-row${danger ? ' rc-row--danger' : ''}`} onClick={onClick}>
    <div
      className="rc-row__icon"
      style={
        danger
          ? { background: 'var(--red-soft)', color: 'var(--red-ink)' }
          : { background: `var(--${tone}-soft)`, color: `var(--${tone}-ink, var(--${tone}))` }
      }
    >
      {icon}
    </div>
    <div className="rc-row__main">
      <div className="rc-row__title">{title}</div>
      {sub && <div className="rc-row__sub">{sub}</div>}
    </div>
    <ChevronLeft size={18} className="rc-row__chev" />
  </button>
);

export const MorePage = () => {
  const navigate = useNavigate();
  const { user, syncStatus, lastSync } = useSync();

  const accountTitle = !user ? 'غير متصل بالسحابة' : user.isAnonymous || !user.email ? 'حساب ضيف' : user.email;
  const accountSub = !user
    ? 'اضغط لتفعيل المزامنة من الإعدادات'
    : `${syncStatus || 'جاهز'}${lastSync ? ` · آخر مزامنة ${lastSync.toLocaleTimeString('ar-SA')}` : ''}`;

  return (
    <div className="rc-screen">
      <TopBar title="المزيد" sub="أدوات وبيانات ومتابعة" />

      <div className="rc-wrap" style={{ paddingTop: 10 }}>
        <div className="rc-card rc-card--flush" style={{ marginBottom: 16 }}>
          <Row
            icon={<UserCircle2 size={20} />}
            tone="purple"
            title={accountTitle}
            sub={accountSub}
            onClick={() => navigate('/settings')}
          />
        </div>

        <div className="rc-eyebrow" style={{ margin: '4px 4px 8px' }}>
          التعلم
        </div>
        <div className="rc-card rc-card--flush" style={{ marginBottom: 16 }}>
          <Row
            icon={<List size={20} />}
            tone="blue"
            title="الأفعال وتصريفها"
            sub="أربعة أزمنة مع أمثلة واقعية"
            onClick={() => navigate('/verbs')}
          />
          <Row
            icon={<BarChart3 size={20} />}
            tone="brand"
            title="تقدّمي"
            sub="المراجعات، السلسلة، وأضعف الكلمات"
            onClick={() => navigate('/progress')}
          />
          <Row
            icon={<MapIcon size={20} />}
            tone="purple"
            title="الخرائط البصرية"
            sub="قاعدة · أمثلة · مصيدة · مراجعة · اختبار"
            onClick={() => navigate('/maps')}
          />
          <Row
            icon={<Film size={20} />}
            tone="blue"
            title="دروس الفيديو"
            sub="استمع · مفردات · جمل · تدريب · اختبار"
            onClick={() => navigate('/videos')}
          />
          <Row
            icon={<Sparkles size={20} />}
            tone="amber"
            title="لوحة اليوم"
            sub="نظرة سريعة على هدفك وكلماتك وقصصك"
            onClick={() => navigate('/dashboard')}
          />
        </div>

        <div className="rc-eyebrow" style={{ margin: '4px 4px 8px' }}>
          الإعدادات والبيانات
        </div>
        <div className="rc-card rc-card--flush" style={{ marginBottom: 16 }}>
          <Row
            icon={<SettingsIcon size={20} />}
            tone="amber"
            title="الإعدادات"
            sub="المظهر، الصوت، الهدف اليومي، الحساب"
            onClick={() => navigate('/settings')}
          />
          <Row
            icon={<Database size={20} />}
            tone="purple"
            title="البيانات والنسخ الاحتياطي"
            sub="تصدير، استيراد، تنظيف المكررات"
            onClick={() => navigate('/settings')}
          />
          <Row
            icon={<Cloud size={20} />}
            tone="blue"
            title="المزامنة السحابية"
            sub={user ? 'مزامنة يدوية فورية' : 'سجّل الدخول من الإعدادات'}
            onClick={() => navigate('/settings')}
          />
        </div>

        <div className="rc-card">
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Info size={18} style={{ color: 'var(--ink-3)', marginTop: 2, flexShrink: 0 }} />
            <div className="rc-sub" style={{ lineHeight: 1.7 }}>
              تطبيق <strong>Repite Conmigo</strong> لتعلم الإسبانية بالعربية. تقدّمك يُحفظ على جهازك، ويمكن مزامنته
              بحسابك حتى تتابع من الجوال والحاسوب.
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.75rem',
              fontWeight: 700,
              color: 'var(--ink-3)',
            }}
          >
            <Download size={14} /> الإصدار {__APP_VERSION__}
          </div>
        </div>
      </div>
    </div>
  );
};

