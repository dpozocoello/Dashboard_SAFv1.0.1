import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/top-movilizadas', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(NULLIF(e.nombre_comun, ''), e.nombre_cientifico, 'SD') AS nombre,
        e.nombre_cientifico,
        e.estado_conservacion,
        ROUND(SUM(d.volumen_movilizado)::numeric, 2) AS vol_movilizado,
        ROUND(SUM(d.volumen_declarado)::numeric, 2) AS vol_declarado,
        COUNT(*)::int AS registros,
        ROUND((SUM(d.volumen_movilizado) / NULLIF(SUM(d.volumen_declarado), 0) * 100)::numeric, 2) AS ratio_pct
      FROM dw.fact_detalle_especies_movilizadas d
      JOIN dw.dim_especie_forestal e ON e.especie_key = d.especie_key
      WHERE d.volumen_movilizado > 0
        AND (e.nombre_comun IS NOT NULL OR e.nombre_cientifico IS NOT NULL)
        AND e.nombre_cientifico NOT IN ('SD', '')
      GROUP BY e.nombre_comun, e.nombre_cientifico, e.estado_conservacion
      ORDER BY vol_movilizado DESC
      LIMIT 20
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener top especies' });
  }
});

router.get('/por-conservacion', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(NULLIF(e.estado_conservacion, ''), 'NO CLASIFICADO') AS estado,
        COUNT(DISTINCT e.especie_key)::int AS especies,
        ROUND(SUM(d.volumen_movilizado)::numeric, 2) AS vol_total
      FROM dw.fact_detalle_especies_movilizadas d
      JOIN dw.dim_especie_forestal e ON e.especie_key = d.especie_key
      WHERE d.volumen_movilizado > 0
      GROUP BY estado
      ORDER BY vol_total DESC NULLS LAST
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener especies por conservación' });
  }
});

export default router;
