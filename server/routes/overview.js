import { Router } from 'express';
import pool from '../config/db.js';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM dw.fact_movilizacion_madera)::int AS total_guias,
        (SELECT COUNT(*) FROM dw.fact_movilizacion_madera WHERE tiene_novedad = true)::int AS guias_con_novedad,
        (SELECT COUNT(*) FROM dw.fact_guia_canje)::int AS total_canjes,
        (SELECT COUNT(*) FROM dw.fact_detalle_especies_movilizadas WHERE volumen_movilizado > volumen_declarado AND volumen_declarado > 0)::int AS alertas_exceso,
        (SELECT COUNT(*) FROM dw.fact_detalle_especies_movilizadas WHERE volumen_movilizado IS NOT NULL AND volumen_declarado > 0)::int AS registros_trazados,
        (SELECT ROUND((SUM(volumen_movilizado) / NULLIF(SUM(volumen_declarado), 0) * 100)::numeric, 2)
          FROM dw.fact_detalle_especies_movilizadas WHERE volumen_declarado > 0) AS indice_presion_pct,
        (SELECT ROUND(SUM(volumen_movilizado)::numeric, 2)
          FROM dw.fact_detalle_especies_movilizadas WHERE volumen_declarado > 0 AND volumen_movilizado IS NOT NULL) AS vol_movilizado_total,
        (SELECT ROUND(SUM(volumen_declarado)::numeric, 2)
          FROM dw.fact_detalle_especies_movilizadas WHERE volumen_declarado > 0) AS vol_declarado_total,
        (SELECT SUM(monto_recaudado) FROM dw.fact_recaudacion_financiera) AS recaudacion_total
    `);
    res.json(result.rows[0]);
  } catch {
    res.status(500).json({ error: 'Error al obtener resumen general' });
  }
});

router.get('/serie-anual', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        t.anio,
        COUNT(m.movilizacion_id)::int AS guias,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado = 'I')::int AS impresas,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado = 'C')::int AS caducadas,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado = 'A')::int AS anuladas,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado = 'B')::int AS bloqueadas,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado = 'G')::int AS guardadas,
        COUNT(m.movilizacion_id) FILTER (WHERE m.estado IS NULL OR m.estado = '')::int AS sin_estado
      FROM dw.fact_movilizacion_madera m
      JOIN dw.dim_tiempo t ON t.tiempo_key = m.fecha_emision_key
      GROUP BY t.anio
      ORDER BY t.anio
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener serie anual' });
  }
});

router.get('/estados-breakdown', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COALESCE(m.estado, 'S/E')                            AS sigla,
        COALESCE(eg.nombre_estado, 'Sin Estado Registrado')  AS nombre_estado,
        COALESCE(eg.descripcion, 'Guía sin estado asignado en origen.') AS descripcion,
        COUNT(*)::int AS total,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2)   AS porcentaje
      FROM dw.fact_movilizacion_madera m
      LEFT JOIN dw.dim_estado_guia eg ON eg.sigla = m.estado
      GROUP BY m.estado, eg.nombre_estado, eg.descripcion
      ORDER BY total DESC
    `);
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: 'Error al obtener breakdown de estados' });
  }
});

export default router;
