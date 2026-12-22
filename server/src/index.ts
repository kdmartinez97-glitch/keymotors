import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import authRoutes from './routes/auth.routes.js';
import vehiclesRoutes from './routes/vehicles.routes.js';
import driversRoutes from './routes/drivers.routes.js';
import reservationsRoutes from './routes/reservations.routes.js';
import financeRoutes from './routes/finance.routes.js';
import clientsRoutes from './routes/clients.routes.js';
import maintenanceRoutes from './routes/maintenance.routes.js';
import { ensureInitialData } from './utils/bootstrapDb.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// Rutas de API REST
app.use('/api/auth', authRoutes);
app.use('/api/vehiculos', vehiclesRoutes);
app.use('/api/choferes', driversRoutes);
app.use('/api/reservaciones', reservationsRoutes);
app.use('/api/finanzas', financeRoutes);
app.use('/api/clientes', clientsRoutes);
app.use('/api/mantenimientos', maintenanceRoutes);

// Endpoint de verificación de estado
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    app: 'KEYMOTORS API REST',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Servir frontend compilado (React / Vite) en producción desde el mismo servidor
const distCandidates = [
  path.resolve(__dirname, '..', '..', 'client', 'dist'),
  path.resolve(process.cwd(), '..', 'client', 'dist'),
  path.resolve(process.cwd(), 'client', 'dist'),
];
const clientDistPath = distCandidates.find((dir) => fs.existsSync(path.join(dir, 'index.html')));

if (clientDistPath) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      res.status(404).json({ success: false, message: 'Ruta no encontrada' });
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

async function startServer() {
  await ensureInitialData();
  app.listen(PORT, () => {
    console.log(`🚀 Servidor KEYMOTORS ejecutándose en el puerto ${PORT}`);
    console.log(`🌐 API disponible en: http://localhost:${PORT}/api/health`);
    if (clientDistPath) {
      console.log(`🖥️ Frontend de producción servido desde: ${clientDistPath}`);
    }
  });
}

startServer();

