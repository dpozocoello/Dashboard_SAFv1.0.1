import React, { useState, useEffect } from 'react';

export default function Header() {
  const [time, setTime] = useState(new Date());
  const [serverOk, setServerOk] = useState(null);

  useEffect(() => {
    const tick = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    const check = () => {
      fetch('/api/health')
        .then(r => r.ok ? setServerOk(true) : setServerOk(false))
        .catch(() => setServerOk(false));
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, []);

  const hhmm = time.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const fecha = time.toLocaleDateString('es-EC', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <header className="header">
      <div className="header-logo">
        <div className="logo-icon">🌿</div>
        <div>
          <div className="logo-text">MAATE · SAF</div>
          <div className="logo-sub">Sistema de Administración Forestal</div>
        </div>
      </div>

      <div className="header-spacer" />

      <div className="header-status">
        <div className={`status-dot`} style={{ background: serverOk === false ? 'var(--danger)' : 'var(--green)', boxShadow: `0 0 6px ${serverOk === false ? 'var(--danger)' : 'var(--green)'}` }} />
        <span>{serverOk === false ? 'API DESCONECTADA' : serverOk === null ? 'CONECTANDO…' : 'SISTEMA OPERATIVO'}</span>
      </div>

      <div className="header-time">{fecha} · {hhmm}</div>
    </header>
  );
}
