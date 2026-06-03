import React from 'react';

export default function KpiCard({ label, value, sub, color = 'accent', icon, loading }) {
  return (
    <div className={`kpi-card ${color}`}>
      {icon && <div className="kpi-icon">{icon}</div>}
      <div className="kpi-label">{label}</div>
      {loading
        ? <div className="kpi-value" style={{ fontSize: 14, color: 'var(--text-muted)' }}>Cargando…</div>
        : <div className={`kpi-value ${color}`}>{value ?? '—'}</div>
      }
      {sub && <div className="kpi-sub">{sub}</div>}
    </div>
  );
}
