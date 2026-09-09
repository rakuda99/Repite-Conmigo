import React from 'react';
import { Star, ClipboardList, Play, AlertTriangle, Dices, FolderInput, Plus, Cloud, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const DeckOptionsModal = ({ isOpen, onClose, deckTitle, isFav, onToggleFavorite, onAddCards, onEditDeck, onStudyFull, onStudyHard, onRandomTest, onExportDeck, onPublishDeck, onMoveAllToMix, onDeleteDeck }) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="modal-overlay" onClick={onClose}>
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="deck-modal"
          onClick={e => e.stopPropagation()}
        >
          <h2 className="modal-title">{deckTitle}</h2>
          
          <div className="modal-options">
            {onAddCards && (
              <button className="modal-btn option-btn" onClick={onAddCards} style={{ border: '2px solid #10b981', backgroundColor: 'rgba(16, 185, 129, 0.12)' }}>
                <Plus size={24} color="#10b981" />
                <div className="option-text">
                  <h4 style={{ color: '#10b981' }}>إضافة ولصق بطاقات وجمل (Copy & Paste / CSV) ➕</h4>
                  <p>إضافة ولصق جمل جديدة أو رفع ملف CSV لتصبح بطاقات داخل هذه المجموعة.</p>
                </div>
              </button>
            )}

            <button className="modal-btn option-btn" onClick={onToggleFavorite}>
              <Star size={24} className="icon-blue" fill={isFav ? '#3b82f6' : 'none'} />
              <div className="option-text">
                <h4>{isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}</h4>
                <p>حفظ هذه المجموعة في قائمة المفضلة للوصول السريع.</p>
              </div>
            </button>
            
            <button className="modal-btn option-btn" onClick={onEditDeck}>
              <ClipboardList size={24} className="icon-cyan" />
              <div className="option-text">
                <h4>تخطيط وتعديل كلمات الجلسة</h4>
                <p>عرض القائمة، زيادة/نقصان عددها، وتبديل الكلمات.</p>
              </div>
            </button>

            <button className="modal-btn option-btn" onClick={onStudyFull}>
              <Play size={24} className="icon-cyan" />
              <div className="option-text">
                <h4>دراسة كامل المجموعة</h4>
                <p>دراسة كل بطاقات المجموعة بالترتيب الأساسي (تظهر بها أيقونات النقل والمسح).</p>
              </div>
            </button>

            {onMoveAllToMix && (
              <button className="modal-btn option-btn" onClick={onMoveAllToMix} style={{ border: '2px solid rgba(168, 85, 247, 0.4)' }}>
                <FolderInput size={24} color="#c084fc" />
                <div className="option-text">
                  <h4 style={{ color: '#c084fc' }}>نقل كافة البطاقات إلى مجموعة mix 🔀</h4>
                  <p>نقل جميع بطاقات هذه المجموعة إلى مجموعة mix وإزالة أي تكرار.</p>
                </div>
              </button>
            )}

            <button className="modal-btn option-btn" onClick={onStudyHard}>
              <AlertTriangle size={24} className="icon-orange" />
              <div className="option-text">
                <h4>الأشياء الصعبة فقط</h4>
                <p>دراسة عشوائية فقط للكلمات الصعبة أو ذات النطق السيء.</p>
              </div>
            </button>

            <button className="modal-btn option-btn" onClick={onRandomTest}>
              <Dices size={24} className="icon-green" />
              <div className="option-text">
                <h4>اختبار عشوائي (Random)</h4>
                <p>خلط بطاقات المجموعة كاملة ودراستها عشوائياً.</p>
              </div>
            </button>

            <button className="modal-btn option-btn" onClick={onExportDeck} style={{ border: '2px solid rgba(28, 176, 246, 0.3)' }}>
              <ClipboardList size={24} color="#1cb0f6" />
              <div className="option-text">
                <h4>تصدير / مشاركة</h4>
                <p>حفظ المجموعة كملف لإرسالها ومشاركتها مع أصدقائك.</p>
              </div>
            </button>

            <button className="modal-btn option-btn" onClick={onPublishDeck} style={{ border: '2px solid #4f46e5', backgroundColor: 'rgba(79, 70, 229, 0.12)' }}>
              <Cloud size={24} color="#818cf8" />
              <div className="option-text">
                <h4 style={{ color: '#818cf8' }}>رفع هذه المجموعة إلى السحابة (للهاتف) ☁️📲</h4>
                <p>إرسال المجموعة مباشرة إلى السحابة لتظهر فوراً في هاتفك داخل «المكتبة السحابية».</p>
              </div>
            </button>

            {onDeleteDeck && (
              <button 
                className="modal-btn option-btn" 
                onClick={onDeleteDeck} 
                style={{ border: '2px solid rgba(239, 68, 68, 0.6)', backgroundColor: 'rgba(239, 68, 68, 0.12)' }}
              >
                <Trash2 size={24} color="#ef4444" />
                <div className="option-text">
                  <h4 style={{ color: '#ef4444' }}>حذف هذه المجموعة نهائياً 🗑️</h4>
                  <p style={{ color: '#fca5a5' }}>حذف المجموعة بالكامل وجميع بطاقاتها من التطبيق.</p>
                </div>
              </button>
            )}
          </div>

          <button className="modal-close-btn" onClick={onClose}>
            إغلاق
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
