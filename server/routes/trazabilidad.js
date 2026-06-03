import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/indice-presion', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ROUND((SUM(volumen_movilizado) / NULLIF(SUM(volumen_declarado), 0) * 100)::numeric, 2) AS indice_presion_pct,
        ROUND(SUM(volumen_movilizado)::numeric, 2) AS vol_movilizado_total,
        ROUND(SUM(volumen_declarado)::numeric, 2) AS vol_declarado_total,
        COUNT(*) FILTER (WHERE volumen_movilizado > volumen_declarado)::int AS registros_exceso,
        COUNT(*) FILTER (WHERE volumen_movilizado < volumen_declarado * 0.5)::int AS registros_deficit,
        COUNT(*)::int AS total_registros
      FROM dw.fact_detalle_especies_movilizadas
      WHERE volumen_declarado > 0 AND volumen_movilizado IS NOT NULL
    `);
    res.json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Error al calcular índice de presión' });
  }
});

router.get('/alertas-exceso', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = 50;
  const offset = (page - 1) * limit;
  try {
    const result = await pool.query(`
      SELECT
        d.detalle_id,
        d.movilizacion_id,
        COALESCE(NULLIF(e.nombre_comun, ''), e.nombre_cientifico, 'SD') AS especie,
        ROUND(d.volumen_declarado::numeric, 4) AS vol_declarado,
        ROUND(d.volumen_movilizado::numeric, 4) AS vol_movilizado,
        ROUND((d.volumen_movilizado / NULLIF(d.volumen_declarado, 0) * 100)::numeric, 2) AS exceso_pct,
        d.cantidad_piezas
      FROM dw.fact_detalle_especies_movilizadas d
      LEFT JOIN dw.dim_especie_forestal e ON e.especie_key = d.especie_key
      WHERE d.volumen_movilizado > d.volumen_declarado AND d.volumen_declarado > 0
      ORDER BY exceso_pct DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener alertas de exceso' });
  }
});

router.get('/alertas-deficit', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || '1', 10));
  const limit = 50;
  const offset = (page - 1) * limit;
  try {
    const result = await pool.query(`
      SELECT
        d.detalle_id,
        d.movilizacion_id,
        COALESCE(NULLIF(e.nombre_comun, ''), e.nombre_cientifico, 'SD') AS especie,
        ROUND(d.volumen_declarado::numeric, 4) AS vol_declarado,
        ROUND(d.volumen_movilizado::numeric, 4) AS vol_movilizado,
        ROUND((d.volumen_movilizado / NULLIF(d.volumen_declarado, 0) * 100)::numeric, 2) AS ratio_pct,
        d.cantidad_piezas
      FROM dw.fact_detalle_especies_movilizadas d
      LEFT JOIN dw.dim_especie_forestal e ON e.especie_key = d.especie_key
      WHERE d.volumen_movilizado < d.volumen_declarado * 0.5
        AND d.volumen_declarado > 0
        AND d.volumen_movilizado IS NOT NULL
      ORDER BY ratio_pct ASC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener alertas de déficit' });
  }
});

router.get('/distribucion-ratio', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        CASE
          WHEN volumen_movilizado > volumen_declarado THEN 'EXCESO (>100%)'
          WHEN volumen_movilizado >= volumen_declarado * 0.9 THEN 'NORMAL (90-100%)'
          WHEN volumen_movilizado >= volumen_declarado * 0.5 THEN 'PARCIAL (50-90%)'
          ELSE 'DEFICIT (<50%)'
        END AS categoria,
        COUNT(*)::int AS registros,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) AS porcentaje
      FROM dw.fact_detalle_especies_movilizadas
      WHERE volumen_declarado > 0 AND volumen_movilizado IS NOT NULL
      GROUP BY 1
      ORDER BY registros DESC
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener distribución de ratio' });
  }
});

export default router;
