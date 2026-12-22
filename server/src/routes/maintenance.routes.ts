import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

const TIPOS_VALIDOS = [
  'SERVICIO_GENERAL',
  'CAMBIO_ACEITE',
  'PREVENTIVO',
  'CORRECTIVO',
  'FRENOS',
  'NEUMATICOS',
  'VERIFICACION',
  'ESTETICA',
];

const ESTADOS_VALIDOS = ['PROGRAMADO', 'EN_PROCESO', 'REALIZADO'];

const normalizeTipo = (raw: unknown): string | null => {
  const cleaned = String(raw ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!cleaned) return null;
  if (TIPOS_VALIDOS.includes(cleaned)) return cleaned;
  return cleaned;
};

const VEHICULO_SELECT = {
  id: true,
  marca: true,
  modelo: true,
  anio: true,
  placas: true,
  kilometraje: true,
  estado: true,
  imagenPrincipal: true,
};

const syncVehicleAfterMaintenance = async (
  vehiculoId: number,
  estadoMantenimiento: string,
  kilometraje?: number
) => {
  const vehiculo = await prisma.vehiculo.findUnique({ where: { id: vehiculoId } });
  if (!vehiculo) return;

  const updates: { kilometraje?: number; estado?: string } = {};

  if (typeof kilometraje === 'number' && Number.isFinite(kilometraje) && kilometraje > vehiculo.kilometraje) {
    updates.kilometraje = Math.round(kilometraje);
  }

  if (estadoMantenimiento === 'EN_PROCESO') {
    updates.estado = 'MANTENIMIENTO';
  } else if (estadoMantenimiento === 'REALIZADO' && vehiculo.estado === 'MANTENIMIENTO') {
    const otrosEnProceso = await prisma.mantenimiento.count({
      where: { vehiculoId, estado: 'EN_PROCESO' },
    });
    if (otrosEnProceso === 0) {
      const reservaEnCurso = await prisma.reservacion.findFirst({
        where: { vehiculoId, estado: 'EN_CURSO' },
      });
      const reservaConfirmada = await prisma.reservacion.findFirst({
        where: { vehiculoId, estado: { in: ['CONFIRMADA', 'PREPARACION'] } },
      });
      updates.estado = reservaEnCurso
        ? 'EN_USO'
        : reservaConfirmada
          ? 'RESERVADO'
          : 'DISPONIBLE';
    }
  }

  if (Object.keys(updates).length > 0) {
    await prisma.vehiculo.update({ where: { id: vehiculoId }, data: updates });
  }
};

// 1. Listar todos los mantenimientos y servicios
router.get('/', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  try {
    const data = await prisma.mantenimiento.findMany({
      include: { vehiculo: { select: VEHICULO_SELECT } },
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
    });
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar mantenimientos',
      error: error.message,
    });
  }
});

// 2. Registrar nuevo mantenimiento / servicio
router.post('/', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const {
      vehiculoId,
      tipo,
      fecha,
      kilometraje,
      costo,
      taller,
      descripcion,
      proximoServicioKm,
      proximoServicioFecha,
      estado,
    } = req.body || {};

    const vId = parseInt(String(vehiculoId), 10);
    const km = parseInt(String(kilometraje), 10);
    const monto = parseFloat(String(costo));

    if (!Number.isFinite(vId) || !taller?.trim() || !descripcion?.trim() || !Number.isFinite(monto) || monto < 0) {
      res.status(400).json({
        success: false,
        message: 'Vehículo, taller, descripción y un costo válido son obligatorios.',
      });
      return;
    }

    const vehiculo = await prisma.vehiculo.findUnique({ where: { id: vId } });
    if (!vehiculo) {
      res.status(404).json({ success: false, message: 'Vehículo no encontrado' });
      return;
    }

    const tipoValido = normalizeTipo(tipo) || 'SERVICIO_GENERAL';
    const estadoValido = ESTADOS_VALIDOS.includes(estado) ? estado : 'REALIZADO';
    const kmValido = Number.isFinite(km) && km >= 0 ? km : vehiculo.kilometraje;
    const proxKm =
      proximoServicioKm !== '' && proximoServicioKm !== null && proximoServicioKm !== undefined
        ? parseInt(String(proximoServicioKm), 10)
        : null;

    const nuevo = await prisma.mantenimiento.create({
      data: {
        vehiculoId: vId,
        tipo: tipoValido,
        fecha: fecha || new Date().toISOString().split('T')[0],
        kilometraje: kmValido,
        costo: monto,
        taller: String(taller).trim(),
        descripcion: String(descripcion).trim(),
        proximoServicioKm: proxKm && Number.isFinite(proxKm) ? proxKm : null,
        proximoServicioFecha: proximoServicioFecha ? String(proximoServicioFecha).trim() : null,
        estado: estadoValido,
      },
      include: { vehiculo: { select: VEHICULO_SELECT } },
    });

    await syncVehicleAfterMaintenance(vId, estadoValido, kmValido);

    res.status(201).json({
      success: true,
      message: 'Mantenimiento registrado correctamente',
      data: nuevo,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar mantenimiento',
      error: error.message,
    });
  }
});

// 3. Actualizar mantenimiento existente
router.put('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: 'ID de mantenimiento inválido' });
      return;
    }

    const existente = await prisma.mantenimiento.findUnique({ where: { id } });
    if (!existente) {
      res.status(404).json({ success: false, message: 'Registro de mantenimiento no encontrado' });
      return;
    }

    const {
      vehiculoId,
      tipo,
      fecha,
      kilometraje,
      costo,
      taller,
      descripcion,
      proximoServicioKm,
      proximoServicioFecha,
      estado,
    } = req.body || {};

    const vId = vehiculoId ? parseInt(String(vehiculoId), 10) : existente.vehiculoId;
    const km = kilometraje !== undefined ? parseInt(String(kilometraje), 10) : existente.kilometraje;
    const monto = costo !== undefined ? parseFloat(String(costo)) : existente.costo;
    const tipoValido = normalizeTipo(tipo) || existente.tipo;
    const estadoValido = estado && ESTADOS_VALIDOS.includes(estado) ? estado : existente.estado;
    const proxKm =
      proximoServicioKm === '' || proximoServicioKm === null
        ? null
        : proximoServicioKm !== undefined
          ? parseInt(String(proximoServicioKm), 10)
          : existente.proximoServicioKm;

    const actualizado = await prisma.mantenimiento.update({
      where: { id },
      data: {
        vehiculoId: Number.isFinite(vId) ? vId : existente.vehiculoId,
        tipo: tipoValido,
        fecha: fecha ? String(fecha) : existente.fecha,
        kilometraje: Number.isFinite(km) && km >= 0 ? km : existente.kilometraje,
        costo: Number.isFinite(monto) && monto >= 0 ? monto : existente.costo,
        taller: taller ? String(taller).trim() : existente.taller,
        descripcion: descripcion ? String(descripcion).trim() : existente.descripcion,
        proximoServicioKm: proxKm && Number.isFinite(proxKm) ? proxKm : null,
        proximoServicioFecha:
          proximoServicioFecha === '' || proximoServicioFecha === null
            ? null
            : proximoServicioFecha !== undefined
              ? String(proximoServicioFecha).trim()
              : existente.proximoServicioFecha,
        estado: estadoValido,
      },
      include: { vehiculo: { select: VEHICULO_SELECT } },
    });

    await syncVehicleAfterMaintenance(actualizado.vehiculoId, estadoValido, actualizado.kilometraje);

    res.json({
      success: true,
      message: 'Mantenimiento actualizado correctamente',
      data: actualizado,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar mantenimiento',
      error: error.message,
    });
  }
});

// 4. Cambio rápido de estatus (PROGRAMADO -> EN_PROCESO -> REALIZADO)
router.patch('/:id/estado', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    const { estado } = req.body || {};

    if (isNaN(id) || !ESTADOS_VALIDOS.includes(estado)) {
      res.status(400).json({ success: false, message: 'ID o estado inválido' });
      return;
    }

    const actualizado = await prisma.mantenimiento.update({
      where: { id },
      data: { estado },
      include: { vehiculo: { select: VEHICULO_SELECT } },
    });

    await syncVehicleAfterMaintenance(actualizado.vehiculoId, estado);

    res.json({
      success: true,
      message: `Estatus actualizado a ${estado}`,
      data: actualizado,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estatus del mantenimiento',
      error: error.message,
    });
  }
});

// 5. Eliminar mantenimiento
router.delete('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    const existente = await prisma.mantenimiento.findUnique({ where: { id } });
    if (!existente) {
      res.status(404).json({ success: false, message: 'Registro no encontrado' });
      return;
    }
    await prisma.mantenimiento.delete({ where: { id } });
    if (existente.estado === 'EN_PROCESO') {
      await syncVehicleAfterMaintenance(existente.vehiculoId, 'REALIZADO');
    }
    res.json({ success: true, message: 'Registro de mantenimiento eliminado' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al eliminar mantenimiento',
      error: error.message,
    });
  }
});

export default router;
