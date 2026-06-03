import express from 'express';
import cors from 'cors';
import overviewRouter from './routes/overview.js';
import movilizacionRouter from './routes/movilizacion.js';
import trazabilidadRouter from './routes/trazabilidad.js';
import geografiaRouter from './routes/geografia.js';
import guiasRouter from './routes/guias.js';
import especiesRouter from './routes/especies.js';

const app = express();
const PORT = 3001;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:4173'] }));
app.use(express.json());

app.use('/api/overview', overviewRouter);
app.use('/api/movilizacion', movilizacionRouter);
app.use('/api/trazabilidad', trazabilidadRouter);
app.use('/api/geografia', geografiaRouter);
app.use('/api/guias', guiasRouter);
app.use('/api/especies', especiesRouter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

app.listen(PORT);
