import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

const uploadDir = path.resolve(process.cwd(), 'uploads', 'vehicles');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten archivos de imagen'));
    }
  }
});

const formatVehicle = (v: any) => ({
  ...v,
  imagenes: JSON.parse(v.imagenesJson || '[]'),
  caracteristicas: JSON.parse(v.caracteristicasJson || '[]'),
  equipamiento: JSON.parse(v.equipamientoJson || '[]')
});

// 1. Obtener todos los vehículos (Público) sincronizando estado real con contratos activos
router.get('/', async (_req, res): Promise<void> => {
  try {
    const [vehiculos, contratosActivos] = await Promise.all([
      prisma.vehiculo.findMany({
        include: { categoria: true }
      }),
      prisma.reservacion.findMany({
        where: { estado: { in: ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'] } },
        select: { vehiculoId: true, estado: true, fechaInicio: true, fechaFin: true }
      })
    ]);

    const formatted = vehiculos.map((v) => {
      const base = formatVehicle(v);
      if (v.estado === 'MANTENIMIENTO' || v.estado === 'FUERA_SERVICIO') {
        return base;
      }

      const enCurso = contratosActivos.find((c) => c.vehiculoId === v.id && c.estado === 'EN_CURSO');
      const reservado = contratosActivos.find(
        (c) => c.vehiculoId === v.id && (c.estado === 'CONFIRMADA' || c.estado === 'PREPARACION')
      );

      const estadoReal = enCurso ? 'EN_USO' : reservado ? 'RESERVADO' : v.estado;
      return { ...base, estado: estadoReal };
    });

    res.json({ success: true, data: formatted });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al consultar flotilla', error: error.message });
  }
});

// 2. Obtener un vehículo por ID (Público)
router.get('/:id', async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const v = await prisma.vehiculo.findUnique({
      where: { id },
      include: { categoria: true, mantenimientos: true }
    });

    if (!v) {
      res.status(404).json({ success: false, message: 'Vehículo no encontrado' });
      return;
    }

    res.json({
      success: true,
      data: formatVehicle(v)
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al obtener vehículo', error: error.message });
  }
});

// 2.5 Subir fotos de vehículos (Solo ADMIN)
router.post('/upload', authenticateToken, requireAdmin, upload.array('images', 10), (req, res): void => {
  const files = (req.files as Express.Multer.File[]) || [];
  const urls = files.map((file) => `/uploads/vehicles/${file.filename}`);
  res.json({ success: true, urls });
});

// 3. Crear vehículo (Solo ADMIN)
router.post('/', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const data = req.body;
    const imagenes = Array.isArray(data.imagenes) ? data.imagenes : [];
    const imagenPrincipal = data.imagenPrincipal || imagenes[0] || '/cars/versa-negro.jpg';

    const nuevo = await prisma.vehiculo.create({
      data: {
        marca: data.marca,
        modelo: data.modelo,
        anio: parseInt(data.anio),
        placas: data.placas,
        vin: data.vin,
        categoriaId: parseInt(data.categoriaId || '1'),
        kilometraje: parseInt(data.kilometraje || '0'),
        transmision: data.transmision || 'AUTOMATICA',
        combustible: data.combustible || 'GASOLINA',
        capacidadPasajeros: parseInt(data.capacidadPasajeros || '5'),
        capacidadMaletas: parseInt(data.capacidadMaletas || '3'),
        precioPorDia: parseFloat(data.precioPorDia),
        precio12Horas: data.precio12Horas !== undefined ? parseFloat(data.precio12Horas) : 900,
        precioHoraExtra: data.precioHoraExtra !== undefined ? parseFloat(data.precioHoraExtra) : 100,
        depositoGarantia: parseFloat(data.depositoGarantia || '3000'),
        estado: data.estado || 'DISPONIBLE',
        permiteConChofer: data.permiteConChofer ?? true,
        permiteSinChofer: data.permiteSinChofer ?? true,
        imagenPrincipal,
        imagenesJson: JSON.stringify(imagenes.length > 0 ? imagenes : [imagenPrincipal]),
        caracteristicasJson: JSON.stringify(data.caracteristicas || []),
        equipamientoJson: JSON.stringify(data.equipamiento || []),
        seguroVigencia: data.seguroVigencia || null,
        polizaSeguro: data.polizaSeguro || null,
        observaciones: data.observaciones || null
      },
      include: { categoria: true }
    });

    res.status(201).json({
      success: true,
      message: 'Vehículo registrado exitosamente',
      data: formatVehicle(nuevo)
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al registrar vehículo', error: error.message });
  }
});

// 4. Actualizar vehículo completo y galería (Solo ADMIN)
router.put('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const data = req.body;

    const updateData: any = {};
    if (data.marca !== undefined) updateData.marca = data.marca;
    if (data.modelo !== undefined) updateData.modelo = data.modelo;
    if (data.anio !== undefined) updateData.anio = parseInt(data.anio);
    if (data.placas !== undefined) updateData.placas = data.placas;
    if (data.vin !== undefined) updateData.vin = data.vin;
    if (data.categoriaId !== undefined) updateData.categoriaId = parseInt(data.categoriaId);
    if (data.kilometraje !== undefined) updateData.kilometraje = parseInt(data.kilometraje);
    if (data.transmision !== undefined) updateData.transmision = data.transmision;
    if (data.combustible !== undefined) updateData.combustible = data.combustible;
    if (data.capacidadPasajeros !== undefined) updateData.capacidadPasajeros = parseInt(data.capacidadPasajeros);
    if (data.capacidadMaletas !== undefined) updateData.capacidadMaletas = parseInt(data.capacidadMaletas);
    if (data.precioPorDia !== undefined) updateData.precioPorDia = parseFloat(data.precioPorDia);
    if (data.precio12Horas !== undefined) updateData.precio12Horas = parseFloat(data.precio12Horas);
    if (data.precioHoraExtra !== undefined) updateData.precioHoraExtra = parseFloat(data.precioHoraExtra);
    if (data.depositoGarantia !== undefined) updateData.depositoGarantia = parseFloat(data.depositoGarantia);
    if (data.estado !== undefined) updateData.estado = data.estado;
    if (data.permiteConChofer !== undefined) updateData.permiteConChofer = Boolean(data.permiteConChofer);
    if (data.permiteSinChofer !== undefined) updateData.permiteSinChofer = Boolean(data.permiteSinChofer);
    if (data.imagenPrincipal !== undefined) updateData.imagenPrincipal = data.imagenPrincipal;
    if (data.imagenes !== undefined) updateData.imagenesJson = JSON.stringify(data.imagenes);
    if (data.caracteristicas !== undefined) updateData.caracteristicasJson = JSON.stringify(data.caracteristicas);
    if (data.equipamiento !== undefined) updateData.equipamientoJson = JSON.stringify(data.equipamiento);
    if (data.seguroVigencia !== undefined) updateData.seguroVigencia = data.seguroVigencia;
    if (data.polizaSeguro !== undefined) updateData.polizaSeguro = data.polizaSeguro;
    if (data.observaciones !== undefined) updateData.observaciones = data.observaciones;

    const actualizado = await prisma.vehiculo.update({
      where: { id },
      data: updateData,
      include: { categoria: true }
    });

    res.json({
      success: true,
      message: 'Vehículo actualizado correctamente',
      data: formatVehicle(actualizado)
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al actualizar vehículo', error: error.message });
  }
});

export default router;
