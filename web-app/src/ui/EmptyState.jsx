import React from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({ icon, title, text, action, compact = false }) {
  return (
    <div className="rc-empty" style={compact ? { padding: '22px 16px' } : undefined}>
      <div className="rc-empty__icon">{icon || <Inbox size={26} />}</div>
      {title && <div className="rc-empty__title">{title}</div>}
      {text && <div className="rc-empty__text">{text}</div>}
      {action}
    </div>
  );
}
