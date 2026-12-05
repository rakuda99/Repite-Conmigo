import React from 'react';
import {
  Star,
  ClipboardList,
  Play,
  AlertTriangle,
  Dices,
  FolderInput,
  Plus,
  Cloud,
  Trash2,
  Download,
  ChevronLeft,
} from 'lucide-react';
import { Sheet } from '../ui/Sheet';

const MenuRow = ({ icon, tone = 'brand', title, sub, onClick, danger = false, chevron = false }) => (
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
    {chevron && <ChevronLeft size={18} className="rc-row__chev" />}
  </button>
);

export const DeckOptionsModal = ({
  isOpen,
  onClose,
  deckTitle,
  isFav,
  onToggleFavorite,
  onAddCards,
  onEditDeck,
  onStudyFull,
  onStudyHard,
  onRandomTest,
  onExportDeck,
  onPublishDeck,
  onMoveAllToMix,
  onDeleteDeck,
}) => (
  <Sheet open={isOpen} onClose={onClose} title={deckTitle || 'المجموعة'} desc="اختر ما تريد فعله">
    <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
      <MenuRow icon={<Play size={18} />} tone="brand" title="دراسة المجموعة" sub="كل البطاقات بالترتيب" onClick={onStudyFull} />
      <MenuRow
        icon={<AlertTriangle size={18} />}
        tone="amber"
        title="الصعبة فقط"
        sub="النصف الأول من البطاقات"
        onClick={onStudyHard}
      />
      <MenuRow icon={<Dices size={18} />} tone="blue" title="اختبار عشوائي" sub="خلط كامل البطاقات" onClick={onRandomTest} />
    </div>

    <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
      {onAddCards && <MenuRow icon={<Plus size={18} />} tone="brand" title="إضافة بطاقات" sub="لصق أو رفع ملف" onClick={onAddCards} />}
      {onEditDeck && <MenuRow icon={<ClipboardList size={18} />} tone="blue" title="تعديل المجموعة" sub="الاسم والبطاقات" onClick={onEditDeck} />}
      {onToggleFavorite && (
        <MenuRow
          icon={<Star size={18} />}
          tone="amber"
          title={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
          sub="وصول سريع من القائمة"
          onClick={onToggleFavorite}
        />
      )}
      {onExportDeck && (
        <MenuRow icon={<Download size={18} />} tone="purple" title="تصدير المجموعة" sub="ملف JSON للمشاركة" onClick={onExportDeck} />
      )}
      {onPublishDeck && (
        <MenuRow icon={<Cloud size={18} />} tone="blue" title="رفع إلى السحابة" sub="لتظهر على أجهزتك" onClick={onPublishDeck} />
      )}
      {onMoveAllToMix && (
        <MenuRow icon={<FolderInput size={18} />} tone="purple" title="نقل الكل إلى mix" sub="مع إزالة المكرر" onClick={onMoveAllToMix} />
      )}
    </div>

    {onDeleteDeck && (
      <div className="rc-card rc-card--flush" style={{ marginBottom: 12 }}>
        <MenuRow icon={<Trash2 size={18} />} title="حذف المجموعة" sub="حذف نهائي مع كل البطاقات" onClick={onDeleteDeck} danger />
      </div>
    )}

    <button type="button" className="rc-btn rc-btn--ghost rc-btn--block" onClick={onClose}>
      إغلاق
    </button>
  </Sheet>
);
