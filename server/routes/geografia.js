import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

const PROVINCE_NAMES = {
  '01': 'AZUAY', '02': 'BOLÍVAR', '03': 'CAÑAR', '04': 'CARCHI',
  '05': 'COTOPAXI', '06': 'CHIMBORAZO', '07': 'EL ORO', '08': 'ESMERALDAS',
  '09': 'GUAYAS', '10': 'IMBABURA', '11': 'LOJA', '12': 'LOS RÍOS',
  '13': 'MANABÍ', '14': 'MORONA SANTIAGO', '15': 'NAPO', '16': 'PASTAZA',
  '17': 'PICHINCHA', '18': 'TUNGURAHUA', '19': 'ZAMORA CHINCHIPE',
  '20': 'GALÁPAGOS', '21': 'SUCUMBÍOS', '22': 'ORELLANA',
  '23': 'SANTO DOMINGO', '24': 'SANTA ELENA',
};

const PROVINCE_CENTROIDS = {
  '01': { lat: -2.8974, lon: -79.0045 }, '02': { lat: -1.5893, lon: -79.0031 },
  '03': { lat: -2.5578, lon: -78.9341 }, '04': { lat: 0.5928, lon: -77.8218 },
  '05': { lat: -0.9335, lon: -78.6158 }, '06': { lat: -1.6652, lon: -78.6536 },
  '07': { lat: -3.2571, lon: -79.9554 }, '08': { lat: 0.9592, lon: -79.6534 },
  '09': { lat: -1.8570, lon: -79.8375 }, '10': { lat: 0.3500, lon: -78.1200 },
  '11': { lat: -3.9931, lon: -79.2048 }, '12': { lat: -1.0225, lon: -79.4547 },
  '13': { lat: -1.0540, lon: -80.4536 }, '14': { lat: -2.3053, lon: -78.1148 },
  '15': { lat: -0.9956, lon: -77.8129 }, '16': { lat: -1.4882, lon: -78.0028 },
  '17': { lat: -0.1807, lon: -78.4678 }, '18': { lat: -1.2543, lon: -78.6222 },
  '19': { lat: -4.0693, lon: -78.9512 }, '20': { lat: -0.9538, lon: -90.9656 },
  '21': { lat: 0.0863, lon: -76.8866 },  '22': { lat: -0.4541, lon: -76.9939 },
  '23': { lat: -0.2522, lon: -79.1719 }, '24': { lat: -2.2261, lon: -80.8593 },
};

router.get('/provincias', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.provincia AS codigo,
        COUNT(DISTINCT m.movilizacion_id)::int AS guias,
        COUNT(DISTINCT m.movilizacion_id) FILTER (WHERE m.tiene_novedad = true)::int AS anomalias,
        COUNT(DISTINCT m.movilizacion_id) FILTER (WHERE m.estado = 'I')::int AS impresas
      FROM dw.fact_movilizacion_madera m
      JOIN dw.dim_predio p ON p.predio_key = m.predio_origen_key
      WHERE p.provincia IS NOT NULL
        AND p.provincia != ''
        AND p.provincia != '0'
        AND length(p.provincia) = 2
      GROUP BY p.provincia
      ORDER BY guias DESC
    `);

    const rows = result.rows.map(r => ({
      ...r,
      nombre: PROVINCE_NAMES[r.codigo] || `PROV-${r.codigo}`,
      ...( PROVINCE_CENTROIDS[r.codigo] || { lat: null, lon: null }),
    }));

    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener datos por provincia' });
  }
});

router.get('/canjes-por-provincia', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        LEFT(id.ruc, 2) AS codigo,
        COUNT(gc.canje_id)::int AS canjes
      FROM dw.fact_guia_canje gc
      JOIN dw.dim_industria_destino id ON id.industria_key = gc.industria_destino_key
      WHERE id.ruc IS NOT NULL
        AND id.ruc != ''
        AND id.ruc != 'SD'
        AND length(id.ruc) >= 2
        AND LEFT(id.ruc, 2) ~ '^[0-9]+$'
        AND LEFT(id.ruc, 2)::int BETWEEN 1 AND 24
      GROUP BY LEFT(id.ruc, 2)
      ORDER BY canjes DESC
    `);

    const rows = result.rows.map(r => ({
      ...r,
      nombre: PROVINCE_NAMES[r.codigo] || `PROV-${r.codigo}`,
      ...( PROVINCE_CENTROIDS[r.codigo] || { lat: null, lon: null }),
    }));

    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener canjes por provincia' });
  }
});

export default router;
