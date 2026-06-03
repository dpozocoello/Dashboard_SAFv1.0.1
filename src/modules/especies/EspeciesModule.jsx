import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from 'recharts';
import KpiCard from '../../components/KpiCard.jsx';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

const CONSERV_COLORS = {
  'NO CLASIFICADO': 'var(--text-muted)',
  'LC': 'var(--green)',
  'NT': 'var(--warning)',
  'VU': 'var(--warning)',
  'EN': 'var(--danger)',
  'CR': '#ff0000',
};

const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '8px 12px', borderRadius: 6, fontSize: 12 }}>
      <div style={{ color: 'var(--text-secondary)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: <strong>{typeof p.value === 'number' ? p.value.toLocaleString() : p.value}</strong></div>)}
    </div>
  );
};

export default function EspeciesModule() {
  const { data: top, loading: tLoad } = useFetch('/api/especies/top-movilizadas');
  const { data: conserv, loading: cLoad } = useFetch('/api/especies/por-conservacion');

  const totalEspecies = top?.length || 0;
  const totalVol = top?.reduce((s, r) => s + (parseFloat(r.vol_movilizado) || 0), 0) || 0;
  const amenazadas = conserv?.filter(c => ['EN', 'CR', 'VU'].includes(c.estado)).reduce((s, c) => s + (c.especies || 0), 0) || 0;

  function fmt(n) {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n?.toFixed ? n.toFixed(2) : String(n);
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Especies Forestales Movilizadas</div>
        <div className="page-subtitle">Trazabilidad por especie · estado de conservación · volúmenes históricos</div>
      </div>

      <div className="kpi-grid">
        <KpiCard label="Especies Identificadas" value={totalEspecies.toString()} color="green" icon="🌳" loading={tLoad} sub="Top 20 por volumen" />
        <KpiCard label="Vol. Total Movilizado" value={`${fmt(totalVol)} m³`} color="accent" icon="🪵" loading={tLoad} sub="Suma top 20 especies" />
        <KpiCard label="Especies Amenazadas" value={amenazadas.toString()} color="danger" icon="🔴" loading={cLoad} sub="EN + CR + VU" />
      </div>

      {amenazadas > 0 && (
        <div className="alert-banner danger">
          🚨 Se detectaron <strong>{amenazadas}</strong> especie(s) en categoría de amenaza movilizadas en el sistema.
        </div>
      )}

      <ChartCard title="Top 20 Especies por Volumen Movilizado (m³)" subtitle="Ranking histórico acumulado">
        {tLoad ? <Loader /> : (
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={(top || []).slice(0, 15)} layout="vertical" margin={{ top: 0, right: 60, bottom: 0, left: 160 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={fmt} />
              <YAxis type="category" dataKey="nombre" tick={{ fill: 'var(--text-primary)', fontSize: 10 }} width={160} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Bar dataKey="vol_movilizado" name="Vol. Movilizado (m³)" radius={[0,3,3,0]}>
                {(top || []).slice(0, 15).map((entry, i) => (
                  <Cell key={i} fill={i < 3 ? 'var(--accent)' : i < 7 ? 'var(--accent-dim)' : 'var(--border-glow)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <div className="grid-2">
        <ChartCard title="Detalle por Especie" subtitle="Ratio movilizado/declarado">
          {tLoad ? <Loader /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Especie</th>
                    <th>Vol. Movil.</th>
                    <th>Ratio</th>
                    <th>Conserv.</th>
                  </tr>
                </thead>
                <tbody>
                  {(top || []).map((r, i) => {
                    const ratio = parseFloat(r.ratio_pct || 0);
                    return (
                      <tr key={i}>
                        <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                        <td>
                          <div style={{ fontSize: 11, color: 'var(--text-primary)', fontWeight: 600 }}>{r.nombre}</div>
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', fontStyle: 'italic' }}>{r.nombre_cientifico}</div>
                        </td>
                        <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)', fontWeight: 600 }}>{fmt(parseFloat(r.vol_movilizado))} m³</td>
                        <td>
                          <span className={`badge ${ratio > 90 ? 'badge-green' : ratio > 50 ? 'badge-warning' : 'badge-danger'}`}>{ratio}%</span>
                        </td>
                        <td>
                          <span className="badge" style={{
                            background: `${CONSERV_COLORS[r.estado_conservacion] || 'var(--text-muted)'}22`,
                            color: CONSERV_COLORS[r.estado_conservacion] || 'var(--text-muted)',
                            border: `1px solid ${CONSERV_COLORS[r.estado_conservacion] || 'var(--border)'}44`
                          }}>
                            {r.estado_conservacion || 'N/C'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>

        <ChartCard title="Categorías de Conservación" subtitle="IUCN · especies movilizadas">
          {cLoad ? <Loader /> : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Estado IUCN</th>
                    <th>Especies</th>
                    <th>Vol. Total</th>
                    <th>Riesgo</th>
                  </tr>
                </thead>
                <tbody>
                  {(conserv || []).map((r, i) => {
                    const isAmenazada = ['EN', 'CR', 'VU'].includes(r.estado);
                    return (
                      <tr key={i}>
                        <td>
                          <span className="badge" style={{
                            background: `${CONSERV_COLORS[r.estado] || 'var(--text-muted)'}22`,
                            color: CONSERV_COLORS[r.estado] || 'var(--text-muted)',
                            border: `1px solid ${CONSERV_COLORS[r.estado] || 'var(--border)'}44`
                          }}>
                            {r.estado}
                          </span>
                        </td>
                        <td style={{ fontVariantNumeric: 'tabular-nums' }}>{r.especies}</td>
                        <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)' }}>
                          {r.vol_total ? `${fmt(parseFloat(r.vol_total))} m³` : '—'}
                        </td>
                        <td>
                          {isAmenazada
                            ? <span className="badge badge-danger">⚠ AMENAZADA</span>
                            : <span className="badge badge-green">OK</span>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
