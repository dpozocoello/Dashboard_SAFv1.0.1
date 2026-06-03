import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Cell, Legend
} from 'recharts';
import KpiCard from '../../components/KpiCard.jsx';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

function fmt(n) {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

const ESTADO_META = {
  I: { label: 'Impresa',  color: 'var(--accent)',   title: 'Vigentes para transporte' },
  C: { label: 'Caducada', color: 'var(--warning)',  title: 'Vigencia expirada' },
  A: { label: 'Anulada',  color: 'var(--danger)',   title: 'Canceladas administrativamente' },
  B: { label: 'Bloqueada',color: '#c084fc',         title: 'Suspendidas por seguridad' },
  G: { label: 'Guardada', color: 'var(--text-muted)',title: 'Borradores no válidos' },
};

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 11 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 6, fontWeight: 700 }}>{label}</div>
      {payload.filter(p => p.value > 0).map(p => (
        <div key={p.name} style={{ color: p.fill || p.color, marginBottom: 2 }}>
          {p.name}: <strong>{fmt(p.value)}</strong>
        </div>
      ))}
    </div>
  );
};

export default function OverviewModule() {
  const { data: kpis,    loading: kLoad } = useFetch('/api/overview');
  const { data: serie,   loading: sLoad } = useFetch('/api/overview/serie-anual');
  const { data: estados, loading: eLoad } = useFetch('/api/overview/estados-breakdown');

  const presion = parseFloat(kpis?.indice_presion_pct || 0);
  const presionColor = presion > 100 ? 'var(--danger)' : presion > 80 ? 'var(--warning)' : 'var(--green)';

  const estadoPrincipal = estados?.find(e => e.sigla === 'I');

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Resumen General del Sistema</div>
        <div className="page-subtitle">Ciclo de vida forestal · Movilización · Trazabilidad · Alertas · dim_estado_guia</div>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total Guías Movilización" value={fmt(kpis?.total_guias)} color="accent" icon="🚛" loading={kLoad} sub="Guías registradas en el DW" />
        <KpiCard label="Guías de Canje" value={fmt(kpis?.total_canjes)} color="green" icon="🔄" loading={kLoad} sub="Intercambio entre industrias" />
        <KpiCard label="Alertas de Exceso" value={fmt(kpis?.alertas_exceso)} color="danger" icon="⚠️" loading={kLoad} sub="Vol. movilizado > declarado" />
        <KpiCard label="Registros Trazados" value={fmt(kpis?.registros_trazados)} color="purple" icon="📦" loading={kLoad} sub="Con volumen registrado" />
        <KpiCard label="Novedades en Guías" value={fmt(kpis?.guias_con_novedad)} color="warning" icon="🔔" loading={kLoad} sub="Flag tiene_novedad = true" />
        <KpiCard
          label="Índice de Presión Forestal"
          value={kpis ? `${presion}%` : '—'}
          color={presion > 100 ? 'danger' : presion > 80 ? 'warning' : 'green'}
          icon="🌲" loading={kLoad} sub="Movilizado / Declarado"
        />
      </div>

      {presion > 100 && (
        <div className="alert-banner danger">
          ⚠️ <strong>ALERTA CRÍTICA:</strong> El volumen movilizado supera el volumen declarado. Índice: {presion}%
        </div>
      )}
      {presion > 70 && presion <= 100 && (
        <div className="alert-banner warning">
          ⚠️ El índice de presión forestal está en {presion}%. Movilización inferior al declarado.
        </div>
      )}

      {/* Presión + Estado oficial side-by-side */}
      <div className="grid-2">
        <ChartCard title="Índice de Presión Forestal" subtitle="Movilizado vs. Declarado (%)">
          {kLoad ? <Loader /> : (
            <div style={{ padding: '10px 0' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 48, fontWeight: 800, color: presionColor }}>{presion}%</span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>del volumen declarado fue movilizado</span>
              </div>
              <div className="progress-bar-track" style={{ height: 10 }}>
                <div className="progress-bar-fill" style={{ width: `${Math.min(presion, 100)}%`, background: presionColor }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, gap: 16 }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Vol. Movilizado</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--accent)' }}>{fmt(parseFloat(kpis?.vol_movilizado_total || 0))} m³</div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>Vol. Declarado</div>
                  <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-secondary)' }}>{fmt(parseFloat(kpis?.vol_declarado_total || 0))} m³</div>
                </div>
              </div>
            </div>
          )}
        </ChartCard>

        {/* Estado oficial según dim_estado_guia */}
        <ChartCard title="Estado Oficial de Guías · dim_estado_guia" subtitle="Cada sigla con su descripción institucional">
          {eLoad ? <Loader /> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(estados || []).map(e => {
                const meta = ESTADO_META[e.sigla] || { label: e.nombre_estado, color: 'var(--text-muted)', title: e.descripcion };
                return (
                  <div key={e.sigla} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flexShrink: 0, width: 28, textAlign: 'center' }}>
                      <span className="badge" style={{
                        background: `${meta.color}18`, color: meta.color,
                        border: `1px solid ${meta.color}40`, fontSize: 10,
                      }}>
                        {e.sigla !== 'S/E' ? e.sigla : '—'}
                      </span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <span style={{ fontSize: 11, color: 'var(--text-primary)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {e.nombre_estado}
                        </span>
                        <span style={{ fontSize: 11, color: meta.color, fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0, marginLeft: 8 }}>
                          {fmt(e.total)} <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>({e.porcentaje}%)</span>
                        </span>
                      </div>
                      <div className="progress-bar-track" style={{ height: 4 }}>
                        <div className="progress-bar-fill" style={{ width: `${e.porcentaje}%`, background: meta.color }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ChartCard>
      </div>

      {/* Serie anual con desglose de estados */}
      <ChartCard title="Evolución Anual de Guías de Movilización" subtitle="Desglose por estado oficial (dim_estado_guia) · 2012 — 2026">
        {sLoad ? <Loader /> : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={serie || []} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="anio" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={fmt} width={50} />
              <Tooltip content={<TT />} />
              <Legend
                wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
                formatter={v => <span style={{ color: 'var(--text-secondary)' }}>{v}</span>}
              />
              <Bar dataKey="sin_estado" name="Sin Estado" stackId="a" fill="var(--text-muted)"   radius={[0,0,0,0]} />
              <Bar dataKey="guardadas"  name="Guardadas"  stackId="a" fill="#475569"              radius={[0,0,0,0]} />
              <Bar dataKey="caducadas"  name="Caducadas"  stackId="a" fill="var(--warning)"       radius={[0,0,0,0]} />
              <Bar dataKey="anuladas"   name="Anuladas"   stackId="a" fill="var(--danger)"        radius={[0,0,0,0]} />
              <Bar dataKey="bloqueadas" name="Bloqueadas" stackId="a" fill="#c084fc"              radius={[0,0,0,0]} />
              <Bar dataKey="impresas"   name="Impresas"   stackId="a" fill="var(--accent)"        radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      {/* Distribución de alertas */}
      <ChartCard title="Distribución de Alertas de Trazabilidad" subtitle="Estado del ciclo de custodia">
        {kLoad ? <Loader /> : (
          <div style={{ padding: '4px 0' }}>
            {[
              { label: 'Registros normales', val: (kpis?.registros_trazados || 0) - (kpis?.alertas_exceso || 0), color: 'var(--green)' },
              { label: 'Alertas de exceso (vol. movilizado > declarado)', val: kpis?.alertas_exceso || 0, color: 'var(--danger)' },
              { label: 'Guías con novedad (flag tiene_novedad)', val: kpis?.guias_con_novedad || 0, color: 'var(--warning)' },
            ].map(row => (
              <div key={row.label} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{row.label}</span>
                  <span style={{ fontSize: 11, color: row.color, fontWeight: 700 }}>{fmt(row.val)}</span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{
                    width: `${Math.min((row.val / Math.max(kpis?.registros_trazados || 1, 1)) * 100, 100)}%`,
                    background: row.color,
                  }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </ChartCard>
    </div>
  );
}
