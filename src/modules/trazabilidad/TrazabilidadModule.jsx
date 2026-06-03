import React, { useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts';
import KpiCard from '../../components/KpiCard.jsx';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

const DIST_COLORS = { 'EXCESO (>100%)': 'var(--danger)', 'NORMAL (90-100%)': 'var(--green)', 'PARCIAL (50-90%)': 'var(--warning)', 'DEFICIT (<50%)': 'var(--accent-dim)' };

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 12 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value?.toLocaleString?.() ?? p.value}</strong></div>)}
    </div>
  );
};

function fmt(n) {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export default function TrazabilidadModule() {
  const [tabAlerta, setTabAlerta] = useState('exceso');
  const [page, setPage] = useState(1);

  const { data: indice, loading: iLoad } = useFetch('/api/trazabilidad/indice-presion');
  const { data: dist, loading: dLoad } = useFetch('/api/trazabilidad/distribucion-ratio');

  const urlAlertas = tabAlerta === 'exceso'
    ? `/api/trazabilidad/alertas-exceso?page=${page}`
    : `/api/trazabilidad/alertas-deficit?page=${page}`;
  const { data: alertas, loading: aLoad } = useFetch(urlAlertas, [tabAlerta, page]);

  const presion = parseFloat(indice?.indice_presion_pct || 0);
  const presionColor = presion > 100 ? 'var(--danger)' : presion > 80 ? 'var(--warning)' : 'var(--green)';

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Trazabilidad & Alertas Forestales</div>
        <div className="page-subtitle">Cadena de custodia · Detección de anomalías · Índice de presión</div>
      </div>

      {indice?.registros_exceso > 0 && (
        <div className="alert-banner danger">
          ⚠️ <strong>ALERTA CRÍTICA:</strong> {indice.registros_exceso.toLocaleString()} registros con volumen movilizado que supera el declarado.
        </div>
      )}
      {indice?.registros_deficit > 500000 && (
        <div className="alert-banner warning">
          ℹ️ {parseInt(indice.registros_deficit).toLocaleString()} registros con movilización inferior al 50% de lo declarado (potencial sub-utilización).
        </div>
      )}

      <div className="kpi-grid">
        <KpiCard label="Índice de Presión" value={`${presion}%`} color={presion > 100 ? 'danger' : presion > 80 ? 'warning' : 'green'} icon="📊" loading={iLoad} sub="Movilizado / Declarado" />
        <KpiCard label="Vol. Movilizado Total" value={`${fmt(parseFloat(indice?.vol_movilizado_total || 0))} m³`} color="accent" icon="🪵" loading={iLoad} sub="Suma registros válidos" />
        <KpiCard label="Vol. Declarado Total" value={`${fmt(parseFloat(indice?.vol_declarado_total || 0))} m³`} color="purple" icon="📋" loading={iLoad} sub="Suma autorizada" />
        <KpiCard label="Alertas Exceso" value={fmt(indice?.registros_exceso)} color="danger" icon="🚨" loading={iLoad} sub="Movilizado > Declarado" />
        <KpiCard label="Alertas Déficit" value={fmt(indice?.registros_deficit)} color="warning" icon="⚠️" loading={iLoad} sub="< 50% del declarado" />
        <KpiCard label="Total Registros" value={fmt(indice?.total_registros)} color="accent" icon="📦" loading={iLoad} sub="Con vol. declarado > 0" />
      </div>

      <div className="grid-2">
        {/* Gauge */}
        <ChartCard title="Medidor de Presión Forestal" subtitle="Relación movilizado/declarado">
          {iLoad ? <Loader /> : (
            <div style={{ padding: '20px 0', textAlign: 'center' }}>
              <div style={{ fontSize: 64, fontWeight: 900, color: presionColor, letterSpacing: -2 }}>{presion}%</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>Índice de presión forestal</div>
              <div className="progress-bar-track" style={{ height: 12, borderRadius: 6 }}>
                <div className="progress-bar-fill" style={{ width: `${Math.min(presion, 100)}%`, background: presionColor, borderRadius: 6 }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>0%</span>
                <span style={{ fontSize: 10, color: 'var(--green)' }}>Normal (≤100%)</span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>100%+</span>
              </div>
            </div>
          )}
        </ChartCard>

        {/* Distribución */}
        <ChartCard title="Distribución de Registros por Categoría" subtitle="Estado de trazabilidad por rango">
          {dLoad ? <Loader /> : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={dist || []} margin={{ top: 4, right: 8, bottom: 60, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="categoria" tick={{ fill: 'var(--text-secondary)', fontSize: 9 }} axisLine={false} tickLine={false} angle={-20} textAnchor="end" interval={0} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={fmt} width={50} />
                <Tooltip content={<TT />} />
                <Bar dataKey="registros" name="Registros" radius={[3,3,0,0]}>
                  {(dist || []).map((entry, i) => (
                    <Cell key={i} fill={DIST_COLORS[entry.categoria] || 'var(--accent-dim)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Tabla alertas */}
      <ChartCard title="Registros de Alerta" subtitle="Anomalías en la cadena de custodia">
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          {['exceso', 'deficit'].map(t => (
            <button key={t} className={`layer-btn${tabAlerta === t ? ' active-layer' : ''}`}
              onClick={() => { setTabAlerta(t); setPage(1); }}>
              {t === 'exceso' ? '🚨 Exceso (>100%)' : '⚠️ Déficit (<50%)'}
            </button>
          ))}
        </div>

        {aLoad ? <Loader /> : (
          <>
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>ID Detalle</th>
                    <th>ID Movilización</th>
                    <th>Especie</th>
                    <th>Vol. Declarado (m³)</th>
                    <th>Vol. Movilizado (m³)</th>
                    <th>{tabAlerta === 'exceso' ? 'Exceso %' : 'Ratio %'}</th>
                    <th>Piezas</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {(alertas || []).map((r, i) => {
                    const ratio = parseFloat(tabAlerta === 'exceso' ? r.exceso_pct : r.ratio_pct);
                    const badge = tabAlerta === 'exceso'
                      ? (ratio > 200 ? 'badge-danger' : 'badge-warning')
                      : (ratio < 20 ? 'badge-danger' : 'badge-warning');
                    return (
                      <tr key={r.detalle_id}>
                        <td style={{ color: 'var(--text-muted)' }}>{(page - 1) * 50 + i + 1}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 10 }}>{r.detalle_id}</td>
                        <td style={{ fontFamily: 'monospace', fontSize: 10, color: 'var(--accent-dim)' }}>{r.movilizacion_id || '—'}</td>
                        <td style={{ color: 'var(--text-primary)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.especie}</td>
                        <td style={{ fontVariantNumeric: 'tabular-nums' }}>{r.vol_declarado}</td>
                        <td style={{ fontVariantNumeric: 'tabular-nums', color: tabAlerta === 'exceso' ? 'var(--danger)' : 'var(--warning)' }}>{r.vol_movilizado}</td>
                        <td><span className={`badge ${badge}`}>{ratio}%</span></td>
                        <td>{r.cantidad_piezas || '—'}</td>
                        <td><span className={`badge ${tabAlerta === 'exceso' ? 'badge-danger' : 'badge-warning'}`}>{tabAlerta.toUpperCase()}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button className="page-btn" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Anterior</button>
              <span className="page-info">Página {page}</span>
              <button className="page-btn" disabled={(alertas || []).length < 50} onClick={() => setPage(p => p + 1)}>Siguiente →</button>
            </div>
          </>
        )}
      </ChartCard>
    </div>
  );
}
