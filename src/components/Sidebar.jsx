import React from 'react';

const NAV_ITEMS = [
  { id: 'overview',     icon: '📊', label: 'Resumen General',       section: 'MONITOREO' },
  { id: 'movilizacion', icon: '🚛', label: 'Movilización de Madera', section: null },
  { id: 'trazabilidad', icon: '🔍', label: 'Trazabilidad & Alertas', section: null, badge: true },
  { id: 'geografia',    icon: '🗺️', label: 'Mapa de Ecuador',        section: 'ANÁLISIS GEO' },
  { id: 'guias',        icon: '📋', label: 'Guías de Canje',          section: 'OPERACIONES' },
  { id: 'especies',     icon: '🌳', label: 'Especies Forestales',    section: null },
];

export default function Sidebar({ active, onSelect }) {
  let lastSection = null;

  return (
    <aside className="sidebar">
      {NAV_ITEMS.map(item => {
        const showSection = item.section && item.section !== lastSection;
        if (item.section) lastSection = item.section;

        return (
          <React.Fragment key={item.id}>
            {showSection && (
              <div className="sidebar-section-title">{item.section}</div>
            )}
            <div
              className={`nav-item${active === item.id ? ' active' : ''}`}
              onClick={() => onSelect(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge && active !== item.id && (
                <span className="nav-badge">!</span>
              )}
            </div>
          </React.Fragment>
        );
      })}

      <div className="sidebar-footer">
        <div>safdatos_dw_local</div>
        <div>Puerto 5432 · dw schema</div>
        <div style={{ marginTop: 4, color: 'var(--accent)', fontSize: 9 }}>v1.0.1 · 2026</div>
      </div>
    </aside>
  );
}
