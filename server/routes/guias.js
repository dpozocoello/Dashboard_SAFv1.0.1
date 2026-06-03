import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/canje-serie', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        t.anio,
        COUNT(gc.canje_id)::int AS canjes,
        COUNT(gc.canje_id) FILTER (WHERE gc.estado = 'A')::int AS activas,
        COUNT(gc.canje_id) FILTER (WHERE gc.estado = 'I')::int AS inactivas
      FROM dw.fact_guia_canje gc
      JOIN dw.dim_tiempo t ON t.tiempo_key = gc.fecha_emision_key
      GROUP BY t.anio
      ORDER BY t.anio
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener serie de canjes' });
  }
});

router.get('/canje-estado', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(NULLIF(estado, ''), 'SIN ESTADO') AS estado,
        COUNT(*)::int AS total
      FROM dw.fact_guia_canje
      GROUP BY estado
      ORDER BY total DESC
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener estados de canje' });
  }
});

router.get('/top-industrias-destino', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id.razon_social,
        id.tipo_industria,
        id.provincia,
        COUNT(gc.canje_id)::int AS canjes_recibidos
      FROM dw.fact_guia_canje gc
      JOIN dw.dim_industria_destino id ON id.industria_key = gc.industria_destino_key
      WHERE id.razon_social IS NOT NULL
        AND id.razon_social NOT IN ('', 'SD', '0', 'N/A')
        AND length(trim(id.razon_social)) > 2
      GROUP BY id.razon_social, id.tipo_industria, id.provincia
      ORDER BY canjes_recibidos DESC
      LIMIT 15
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener top industrias' });
  }
});

router.get('/recientes', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        gc.canje_id,
        gc.codigo_canje,
        gc.estado,
        gc.volumen_canjeado_m3,
        t.fecha::text AS fecha,
        t.anio,
        io.razon_social AS industria_origen,
        id.razon_social AS industria_destino,
        a.nombre_completo AS transportista
      FROM dw.fact_guia_canje gc
      JOIN dw.dim_tiempo t ON t.tiempo_key = gc.fecha_emision_key
      LEFT JOIN dw.dim_industria_destino io ON io.industria_key = gc.industria_origen_key
      LEFT JOIN dw.dim_industria_destino id ON id.industria_key = gc.industria_destino_key
      LEFT JOIN dw.dim_actor_forestal a ON a.actor_key = gc.actor_transportista_key
      ORDER BY t.fecha DESC NULLS LAST, gc.canje_id DESC
      LIMIT 50
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener guías de canje recientes' });
  }
});

export default router;
