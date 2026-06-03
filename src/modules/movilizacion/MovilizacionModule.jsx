import React, { useState } from 'react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell
} from 'recharts';
import KpiCard from '../../components/KpiCard.jsx';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

const YEARS = ['', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];

const ESTADO_STYLE = {
  'Impresa':              { badge: 'badge-accent',   dot: 'var(--accent)' },
  'Caducada':             { badge: 'badge-warning',  dot: 'var(--warning)' },
  'Anulada':              { badge: 'badge-danger',   dot: 'var(--danger)' },
  'Bloqueada':            { badge: 'badge-danger',   dot: '#c084fc' },
  'Guardada':             { badge: 'badge-muted',    dot: 'var(--text-muted)' },
  'Eliminada':            { badge: 'badge-muted',    dot: '#475569' },
  'Sin Estado Registrado':{ badge: 'badge-muted',    dot: 'var(--text-muted)' },
};

const PIE_COLORS = [
  'var(--accent)', 'var(--warning)', 'var(--danger)',
  '#c084fc', 'var(--text-muted)', '#475569', 'var(--green)',
];

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 12 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: <strong>{p.value?.toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
};

const CustomPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, nombre_estado, porcentaje }) => {
  if (parseFloat(porcentaje) < 0.5) return null;
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 24;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text x={x} y={y} fill="var(--text-secondary)" textAnchor={x > cx ? 'start' : 'end'} fontSize={10}>
      {nombre_estado} {porcentaje}%
    </text>
  );
};

export default function MovilizacionModule() {
  const [anio, setAnio] = useState('');
  const url = `/api/movilizacion/serie-mensual${anio ? `?anio=${anio}` : ''}`;

  const { data: mensual,  loading: mLoad } = useFetch(url, [anio]);
  const { data: estados,  loading: eLoad } = useFetch('/api/movilizacion/por-estado');
  const { data: predios,  loading: pLoad } = useFetch('/api/movilizacion/top-predios');
  const { data: recientes,loading: rLoad } = useFetch('/api/movilizacion/recientes');

  const totalMensual = mensual?.reduce((s, r) => s + (r.guias || 0), 0) || 0;
  const estadoVigente  = estados?.find(e => e.sigla === 'I');
  const estadoCaducada = estados?.find(e => e.sigla === 'C');

  // Calcular porcentaje client-side (el endpoint /por-estado no lo expone)
  const totalEstados = estados?.reduce((s, e) => s + (e.total || 0), 0) || 1;
  const estadosConPct = (estados || []).map(e => ({
    ...e,
    pct: ((e.total || 0) / totalEstados * 100).toFixed(2),
  }));

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Movilización de Madera</div>
        <div className="page-subtitle">Guías de movilización · ciclo de transporte forestal · estado oficial según dim_estado_guia</div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <KpiCard label="Guías en período" value={totalMensual.toLocaleString()} color="accent" icon="🚛" loading={mLoad} sub={anio || 'Todos los años'} />
        <KpiCard label="Impresas (Vigentes)" value={estadoVigente?.total?.toLocaleString() ?? '—'} color="green" icon="✅" loading={eLoad} sub={estadoVigente?.descripcion ?? ''} />
        <KpiCard label="Caducadas" value={estadoCaducada?.total?.toLocaleString() ?? '—'} color="warning" icon="⏰" loading={eLoad} sub={estadoCaducada?.descripcion ?? ''} />
        <KpiCard label="Predios activos" value={predios?.length?.toString() || '—'} color="purple" icon="🌲" loading={pLoad} sub="Top 15 por guías" />
      </div>

      {/* Catálogo de estados */}
      {!eLoad && estados && (
        <ChartCard title="Catálogo Oficial de Estados · dim_estado_guia" subtitle="Descripción completa de cada estado vinculado a las guías de movilización">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {estadosConPct.map(e => {
              const style = ESTADO_STYLE[e.nombre_estado] || ESTADO_STYLE['Sin Estado Registrado'];
              return (
                <div key={e.sigla} style={{
                  background: 'var(--bg-surface)', border: '1px solid var(--border)',
                  borderRadius: 6, padding: '10px 14px',
                  borderLeft: `3px solid ${style.dot}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className={`badge ${style.badge}`}>{e.sigla !== 'S/E' ? e.sigla : '—'}</span>
                    <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-primary)' }}>{e.nombre_estado}</span>
                    <span style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 13, color: style.dot, fontVariantNumeric: 'tabular-nums' }}>
                      {e.total?.toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{e.descripcion}</div>
                  <div style={{ marginTop: 6 }}>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{
                        width: `${e.pct ?? 0}%`,
                        background: style.dot,
                      }} />
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{e.pct}% del total</div>
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      )}

      {/* Filtro año */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Filtrar por año:</span>
        <select value={anio} onChange={e => setAnio(e.target.value)} style={{ fontSize: 12 }}>
          {YEARS.map(y => <option key={y} value={y}>{y || 'Todos'}</option>)}
        </select>
      </div>

      <div className="grid-2">
        <ChartCard title="Guías por Mes" subtitle={`Período: ${anio || 'histórico'}`}>
          {mLoad ? <Loader /> : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={mensual || []} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="nombre_mes" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} width={45} />
                <Tooltip content={<TT />} />
                <Line type="monotone" dataKey="guias" name="Guías" stroke="var(--accent)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Distribución por Estado Oficial" subtitle="Proporción según dim_estado_guia">
          {eLoad ? <Loader /> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={estados || []}
                  dataKey="total"
                  nameKey="nombre_estado"
                  cx="50%" cy="50%"
                  outerRadius={65}
                  labelLine={false}
                  label={CustomPieLabel}
                >
                  {(estados || []).map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 11, maxWidth: 240 }}>
                        <div style={{ fontWeight: 700, marginBottom: 4, color: payload[0].fill }}>[{d.sigla}] {d.nombre_estado}</div>
                        <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{d.descripcion}</div>
                        <div style={{ color: 'var(--text-primary)' }}>Total: <strong>{d.total?.toLocaleString()}</strong> ({d.porcentaje}%)</div>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Top predios con desglose de estados */}
      <ChartCard title="Top 15 Predios por Guías Emitidas" subtitle="Con desglose por estado de la guía (Vigentes · Caducadas · Invalidadas)">
        {pLoad ? <Loader /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Predio</th>
                  <th>Prov.</th>
                  <th>Total</th>
                  <th>Vigentes (I)</th>
                  <th>Caducadas (C)</th>
                  <th>Invalidadas</th>
                  <th>Proporción</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const maxG = Math.max(...(predios || []).map(p => p.guias || 0), 1);
                  return (predios || []).map((r, i) => (
                    <tr key={i}>
                      <td style={{ color: i < 3 ? 'var(--accent)' : 'var(--text-muted)', fontWeight: i < 3 ? 700 : 400 }}>{i + 1}</td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{r.nombre_predio}</td>
                      <td><span className="badge badge-muted">{r.provincia || '—'}</span></td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)', fontWeight: 700 }}>{r.guias?.toLocaleString()}</td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--green)' }}>{r.vigentes?.toLocaleString()}</td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--warning)' }}>{r.caducadas?.toLocaleString()}</td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--danger)' }}>{r.invalidadas?.toLocaleString()}</td>
                      <td style={{ minWidth: 100 }}>
                        <div className="progress-bar-track">
                          <div className="progress-bar-fill" style={{ width: `${((r.guias || 0) / maxG * 100).toFixed(1)}%`, background: 'var(--accent)' }} />
                        </div>
                      </td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>

      {/* Tabla recientes con estado legible */}
      <ChartCard title="Últimas 50 Guías de Movilización" subtitle="Estado descriptivo según dim_estado_guia · tooltip con descripción completa">
        {rLoad ? <Loader /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código Guía</th>
                  <th>Estado</th>
                  <th>Predio</th>
                  <th>Prov.</th>
                  <th>Transportista</th>
                  <th>Impresa</th>
                  <th>Novedad</th>
                  <th>Año</th>
                  <th>Mes</th>
                </tr>
              </thead>
              <tbody>
                {(recientes || []).map(r => {
                  const style = ESTADO_STYLE[r.nombre_estado] || ESTADO_STYLE['Sin Estado Registrado'];
                  return (
                    <tr key={r.movilizacion_id}>
                      <td>
                        <code style={{ fontSize: 11, color: 'var(--accent)' }}>{r.codigo_guia || '—'}</code>
                      </td>
                      <td>
                        <span
                          className={`badge ${style.badge}`}
                          title={r.estado_descripcion || r.nombre_estado}
                          style={{ cursor: 'help' }}
                        >
                          {r.estado_sigla ? `${r.estado_sigla} · ` : ''}{r.nombre_estado}
                        </span>
                      </td>
                      <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {r.nombre_predio || '—'}
                      </td>
                      <td><span className="badge badge-muted">{r.provincia || '—'}</span></td>
                      <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11 }}>
                        {r.transportista || '—'}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.es_impresa
                          ? <span className="badge badge-green">Sí</span>
                          : <span className="badge badge-muted">No</span>}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {r.tiene_novedad
                          ? <span className="badge badge-danger">⚠ Sí</span>
                          : <span className="badge badge-muted">—</span>}
                      </td>
                      <td>{r.anio}</td>
                      <td>{r.mes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
