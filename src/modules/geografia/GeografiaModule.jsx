import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import ChartCard from '../../components/ChartCard.jsx';
import Loader from '../../components/Loader.jsx';
import { useFetch } from '../../hooks/useFetch.js';

const LAYERS = [
  { id: 'guias',     label: 'Capa 1 · Guías Emitidas',   color: '#00d4ff', field: 'guias',    desc: 'Total de guías de movilización emitidas por provincia de origen del predio' },
  { id: 'canjes',    label: 'Capa 2 · Guías de Canje',   color: '#00e87a', field: 'canjes',   desc: 'Guías de canje hacia industrias destino (provincia derivada del RUC)' },
  { id: 'impresas',  label: 'Capa 3 · Guías Impresas',   color: '#a78bfa', field: 'impresas', desc: 'Guías de movilización con estado Impresa (I) por provincia' },
  { id: 'anomalias', label: 'Capa 4 · Anomalías',        color: '#ff4444', field: 'anomalias',desc: 'Guías con flag "tiene_novedad". Alerta geográfica de irregularidades.' },
];

function getRadius(val, max) {
  if (!val || !max) return 4;
  return Math.max(5, Math.min(52, (val / max) * 52));
}

export default function GeografiaModule() {
  const [activeLayer, setActiveLayer] = useState('guias');

  const { data: provincias, loading: pLoad } = useFetch('/api/geografia/provincias');
  const { data: canjesRaw, loading: cLoad } = useFetch('/api/geografia/canjes-por-provincia');

  const loading = pLoad || cLoad;

  // Fusionar datos de canjes sobre el array de provincias
  const canjesMap = Object.fromEntries((canjesRaw || []).map(r => [r.codigo, r.canjes]));

  const merged = (provincias || []).map(p => ({
    ...p,
    canjes: canjesMap[p.codigo] || 0,
  }));

  // Provincias con coordenadas válidas para el mapa
  const validProv = merged.filter(p => p.lat && p.lon);

  const layer = LAYERS.find(l => l.id === activeLayer);
  const field = layer?.field || 'guias';
  const layerColor = layer?.color || '#00d4ff';
  const maxVal = Math.max(...validProv.map(p => p[field] || 0), 1);

  // Provincias con canjes pero sin datos de movilización (pueden aparecer solo en canje)
  const canjesSolos = (canjesRaw || []).filter(
    c => c.lat && c.lon && !merged.find(p => p.codigo === c.codigo)
  );

  const topByLayer = [...merged]
    .sort((a, b) => (b[field] || 0) - (a[field] || 0))
    .filter(p => (p[field] || 0) > 0)
    .slice(0, 10);

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Mapa Interactivo · Ecuador</div>
        <div className="page-subtitle">Distribución geoespacial de actividad forestal · 4 capas conmutables</div>
      </div>

      <div className="layer-toggle">
        {LAYERS.map(l => (
          <button
            key={l.id}
            className={`layer-btn${activeLayer === l.id ? ' active-layer' : ''}`}
            onClick={() => setActiveLayer(l.id)}
            style={activeLayer === l.id ? { borderColor: l.color, color: l.color, background: `${l.color}12` } : {}}
          >
            {l.label}
          </button>
        ))}
      </div>

      {layer && (
        <div className="alert-banner info" style={{ marginBottom: 12 }}>
          🗺️ <strong>{layer.label}:</strong> {layer.desc}
        </div>
      )}

      <ChartCard title="Ecuador · Mapa de Calor por Provincia" subtitle="Círculos proporcionales al valor de la capa activa">
        {loading ? <Loader text="Cargando datos geográficos…" /> : (
          <>
            <div className="map-container">
              <MapContainer
                center={[-1.8, -78.5]}
                zoom={6}
                style={{ height: '100%', width: '100%' }}
                scrollWheelZoom
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="© OpenStreetMap"
                  opacity={0.55}
                />

                {/* Provincias con datos de movilización */}
                {validProv.map(p => {
                  const val = p[field] || 0;
                  if (val === 0) return null;
                  return (
                    <CircleMarker
                      key={`mov-${p.codigo}`}
                      center={[p.lat, p.lon]}
                      radius={getRadius(val, maxVal)}
                      pathOptions={{
                        color: layerColor,
                        fillColor: layerColor,
                        fillOpacity: 0.45,
                        weight: 1.5,
                        opacity: 0.85,
                      }}
                    >
                      <Popup>
                        <strong style={{ fontSize: 13 }}>{p.nombre}</strong>
                        <hr style={{ border: 'none', borderTop: '1px solid #1a3356', margin: '6px 0' }} />
                        <div>🚛 Guías movilización: <strong>{p.guias?.toLocaleString()}</strong></div>
                        <div>🔄 Guías de canje: <strong style={{ color: '#00e87a' }}>{p.canjes?.toLocaleString()}</strong></div>
                        <div>📄 Impresas: <strong>{p.impresas?.toLocaleString()}</strong></div>
                        <div>⚠️ Anomalías: <strong style={{ color: p.anomalias > 0 ? '#ff4444' : '#00e87a' }}>{p.anomalias?.toLocaleString()}</strong></div>
                      </Popup>
                    </CircleMarker>
                  );
                })}

                {/* Provincias solo en canjes (sin movilizaciones registradas) */}
                {activeLayer === 'canjes' && canjesSolos.map(p => (
                  <CircleMarker
                    key={`canje-${p.codigo}`}
                    center={[p.lat, p.lon]}
                    radius={getRadius(p.canjes, maxVal)}
                    pathOptions={{ color: '#00e87a', fillColor: '#00e87a', fillOpacity: 0.35, weight: 1.5, opacity: 0.7 }}
                  >
                    <Popup>
                      <strong>{p.nombre}</strong><br />
                      🔄 Guías de canje: <strong>{p.canjes?.toLocaleString()}</strong>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>

            <div className="map-legend">
              {LAYERS.map(l => (
                <div className="legend-item" key={l.id}>
                  <div className="legend-dot" style={{ background: l.color, boxShadow: activeLayer === l.id ? `0 0 6px ${l.color}` : 'none' }} />
                  <span style={{ color: activeLayer === l.id ? l.color : 'var(--text-secondary)' }}>{l.label.split(' · ')[1]}</span>
                </div>
              ))}
              <div className="legend-item" style={{ marginLeft: 'auto' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>Tamaño ∝ valor relativo de la capa activa</span>
              </div>
            </div>
          </>
        )}
      </ChartCard>

      {/* Tabla ranking */}
      <ChartCard
        title={`Ranking por: ${layer?.label || ''}`}
        subtitle="Top 10 provincias en la capa actualmente seleccionada"
      >
        {loading ? <Loader /> : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Provincia</th>
                  <th>Código</th>
                  <th style={{ color: layerColor }}>▶ Valor activo</th>
                  <th>Guías Movil.</th>
                  <th>Canjes</th>
                  <th>Impresas</th>
                  <th>Anomalías</th>
                  <th>Proporción</th>
                </tr>
              </thead>
              <tbody>
                {topByLayer.map((p, i) => (
                  <tr key={p.codigo}>
                    <td style={{ color: i < 3 ? layerColor : 'var(--text-muted)', fontWeight: i < 3 ? 700 : 400 }}>{i + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.nombre}</td>
                    <td><span className="badge badge-muted">{p.codigo}</span></td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', color: layerColor, fontWeight: 700 }}>
                      {(p[field] || 0).toLocaleString()}
                    </td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--accent)' }}>{p.guias?.toLocaleString()}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums', color: '#00e87a' }}>{p.canjes?.toLocaleString()}</td>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>{p.impresas?.toLocaleString()}</td>
                    <td>
                      <span className={`badge ${p.anomalias > 0 ? 'badge-danger' : 'badge-green'}`}>
                        {p.anomalias?.toLocaleString()}
                      </span>
                    </td>
                    <td style={{ minWidth: 110 }}>
                      <div className="progress-bar-track">
                        <div className="progress-bar-fill" style={{
                          width: `${(((p[field] || 0) / maxVal) * 100).toFixed(1)}%`,
                          background: layerColor,
                        }} />
                      </div>
                    </td>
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
