import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/serie-mensual', async (req, res) => {
  const { anio } = req.query;
  try {
    const params = [];
    let where = '';
    if (anio) {
      params.push(parseInt(anio, 10));
      where = `WHERE t.anio = $1`;
    }
    const result = await pool.query(`
      SELECT
        t.anio,
        t.mes,
        t.nombre_mes,
        COUNT(m.movilizacion_id)::int AS guias
      FROM dw.fact_movilizacion_madera m
      JOIN dw.dim_tiempo t ON t.tiempo_key = m.fecha_emision_key
      ${where}
      GROUP BY t.anio, t.mes, t.nombre_mes
      ORDER BY t.anio, t.mes
    `, params);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener serie mensual' });
  }
});

router.get('/por-estado', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(m.estado, 'S/E')                            AS sigla,
        COALESCE(eg.nombre_estado, 'Sin Estado Registrado')  AS nombre_estado,
        COALESCE(eg.descripcion,   'Guía sin estado asignado en origen.') AS descripcion,
        COUNT(*)::int AS total
      FROM dw.fact_movilizacion_madera m
      LEFT JOIN dw.dim_estado_guia eg ON eg.sigla = m.estado
      GROUP BY m.estado, eg.nombre_estado, eg.descripcion
      ORDER BY total DESC
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener estados' });
  }
});

router.get('/top-predios', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        p.nombre_predio,
        p.provincia,
        COUNT(m.movilizacion_id)::int                                          AS guias,
        COUNT(m.movilizacion_id) FILTER (WHERE eg.sigla = 'I')::int            AS vigentes,
        COUNT(m.movilizacion_id) FILTER (WHERE eg.sigla = 'C')::int            AS caducadas,
        COUNT(m.movilizacion_id) FILTER (WHERE eg.sigla IN ('A','B','E'))::int AS invalidadas
      FROM dw.fact_movilizacion_madera m
      JOIN dw.dim_predio p ON p.predio_key = m.predio_origen_key
      LEFT JOIN dw.dim_estado_guia eg ON eg.sigla = m.estado
      WHERE p.nombre_predio IS NOT NULL
        AND p.nombre_predio NOT IN ('', 'SD', '0', 'N/A', 'NA', 'S/D')
        AND length(trim(p.nombre_predio)) > 1
      GROUP BY p.nombre_predio, p.provincia
      ORDER BY guias DESC
      LIMIT 15
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener top predios' });
  }
});

router.get('/recientes', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        m.movilizacion_id,
        m.codigo_guia,
        m.estado                                                         AS estado_sigla,
        COALESCE(eg.nombre_estado, 'Sin Estado')                         AS nombre_estado,
        COALESCE(eg.descripcion, '')                                     AS estado_descripcion,
        m.tiene_novedad,
        m.es_impresa,
        t.fecha::text AS fecha,
        t.anio,
        t.mes,
        p.nombre_predio,
        p.provincia,
        a.nombre_completo AS transportista
      FROM dw.fact_movilizacion_madera m
      JOIN dw.dim_tiempo t ON t.tiempo_key = m.fecha_emision_key
      LEFT JOIN dw.dim_estado_guia eg ON eg.sigla = m.estado
      LEFT JOIN dw.dim_predio p ON p.predio_key = m.predio_origen_key
      LEFT JOIN dw.dim_actor_forestal a ON a.actor_key = m.actor_transportista_key
      ORDER BY t.fecha DESC NULLS LAST, m.movilizacion_id DESC
      LIMIT 50
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener guías recientes' });
  }
});

export default router;
