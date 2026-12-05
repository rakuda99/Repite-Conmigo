import React from 'react';

export function StatTile({ icon, value, label, tone = 'brand', suffix }) {
  const bg = `var(--${tone}-soft)`;
  const fg = `var(--${tone}-ink, var(--${tone}))`;
  return (
    <div className="rc-stat">
      {icon && (
        <div className="rc-stat__icon" style={{ background: bg, color: fg }}>
          {icon}
        </div>
      )}
      <div className="rc-stat__val rc-num">
        {value}
        {suffix ? <span style={{ fontSize: '0.9rem', fontWeight: 700, marginInlineStart: 3 }}>{suffix}</span> : null}
      </div>
      <div className="rc-stat__label">{label}</div>
    </div>
  );
}

export function BarChart({ data = [], maxBarHeight = 96 }) {
  const max = Math.max(1, ...data.map((d) => Number(d.value) || 0));
  return (
    <div className="rc-chart" role="img" aria-label="نشاط آخر سبعة أيام">
      {data.map((d) => {
        const h = Math.max(4, Math.round(((Number(d.value) || 0) / max) * maxBarHeight));
        return (
          <div className="rc-chart__col" key={d.date || d.label}>
            <div className="rc-chart__barwrap">
              <div
                className={`rc-chart__bar${d.isToday ? ' is-today' : d.value > 0 ? ' is-active' : ''}`}
                style={{ height: h }}
                title={`${d.label}: ${d.value}`}
              />
            </div>
            <div className={`rc-chart__label${d.isToday ? ' is-today' : ''}`}>{d.label}</div>
          </div>
        );
      })}
    </div>
  );
}
