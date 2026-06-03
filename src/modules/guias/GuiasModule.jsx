import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell
} from 'recharts';
import KpiCard from '../../components/KpiCard.jsx';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

const PIE_COLORS = ['var(--accent)', 'var(--green)', 'var(--warning)', 'var(--danger)', '#a78bfa'];

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 12 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: <strong>{p.value?.toLocaleString()}</strong></div>)}
    </div>
  );
};

export default function GuiasModule() {
  const { data: serie, loading: sLoad } = useFetch('/api/guias/canje-serie');
  const { data: estados, loading: eLoad } = useFetch('/api/guias/canje-estado');
  const { data: industrias, loading: iLoad } = useFetch('/api/guias/top-industrias-destino');
  const { data: recientes, loading: rLoad } = useFetch('/api/guias/recientes');

  const totalCanjes = serie?.reduce((s, r) => s + (r.canjes || 0), 0) || 0;
  const peakYear = serie?.reduce((a, b) => ((b.canjes || 0) > (a.canjes || 0) ? b : a), {})?.anio;

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Guías de Canje</div>
        <div className="page-subtitle">Trazabilidad inter-industrial · flujo entre aserraderos e industrias forestales</div>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Total Guías de Canje" value={totalCanjes.toLocaleString()} color="accent" icon="🔄" loading={sLoad} sub="Histórico completo" />
        <KpiCard label="Año Pico" value={peakYear || '—'} color="green" icon="📈" loading={sLoad} sub="Mayor cantidad de canjes" />
        <KpiCard label="Industrias Destino" value={industrias?.length?.toString() || '—'} color="purple" icon="🏭" loading={iLoad} sub="Top 15 receptoras" />
      </div>

      <div className="grid-2">
        <ChartCard title="Evolución de Guías de Canje por Año" subtitle="Flujo inter-industrial 2012—2026">
          {sLoad ? <Loader /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={serie || []} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="anio" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} width={50} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
                <Tooltip content={<TT />} />
                <Bar dataKey="canjes" name="Canjes" fill="var(--green)" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Estado de Guías de Canje" subtitle="Distribución por estado">
          {eLoad ? <Loader /> : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={estados || []} dataKey="total" nameKey="estado" cx="50%" cy="50%" outerRadius={70}
                  label={({ estado, percent }) => `${estado} ${(percent * 100).toFixed(0)}%`}
                  labelLine={{ stroke: 'var(--border)' }}>
                  {(estados || []).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<TT />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <ChartCard title="Top 15 Industrias Destino" subtitle="Mayor recepción de guías de canje">
        {iLoad ? <Loader /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Razón Social</th>
                  <th>Tipo Industria</th>
                  <th>Provincia</th>
                  <th>Canjes Recibidos</th>
                  <th>Proporción</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const maxC = Math.max(...(industrias || []).map(i => i.canjes_recibidos || 0), 1);
                  return (industrias || []).map((r, i) => (
                    <tr key={i}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-primary)' }}>{r.razon_social}</td>
                      <td><span className="badge badge-accent">{r.tipo_industria || 'N/A'}</span></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{r.provincia || '—'}</td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--green)', fontWeight: 700 }}>{r.canjes_recibidos?.toLocaleString()}</td>
                      <td style={{ minWidth: 100 }}>
                        <div className="progress-bar-track">
                          <div className="progress-bar-fill" style={{ width: `${(r.canjes_recibidos / maxC * 100).toFixed(1)}%`, background: 'var(--green)' }} />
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

      <ChartCard title="Últimas 50 Guías de Canje" subtitle="Ordenadas por fecha descendente">
        {rLoad ? <Loader /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Estado</th>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Transportista</th>
                  <th>Vol. m³</th>
                  <th>Año</th>
                </tr>
              </thead>
              <tbody>
                {(recientes || []).map(r => (
                  <tr key={r.canje_id}>
                    <td><code style={{ fontSize: 10, color: 'var(--green)' }}>{r.codigo_canje || '—'}</code></td>
                    <td><span className={`badge ${r.estado === 'A' ? 'badge-green' : r.estado === 'I' ? 'badge-accent' : 'badge-muted'}`}>{r.estado || 'S/E'}</span></td>
                    <td style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11 }}>{r.industria_origen || '—'}</td>
                    <td style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11 }}>{r.industria_destino || '—'}</td>
                    <td style={{ maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 11 }}>{r.transportista || '—'}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{r.volumen_canjeado_m3 != null ? parseFloat(r.volumen_canjeado_m3).toFixed(2) : '—'}</td>
                    <td>{r.anio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </ChartCard>
    </div>
  );
}
