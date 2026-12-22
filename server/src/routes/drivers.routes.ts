import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

const ESTADOS_VALIDOS = ['DISPONIBLE', 'ASIGNADO', 'DESCANSO', 'INACTIVO'];

// 1. Obtener lista completa de choferes reales desde Prisma con historial de asignaciones
router.get('/', async (_req, res): Promise<void> => {
  try {
    const choferes = await prisma.chofer.findMany({
      include: {
        reservaciones: {
          select: {
            id: true,
            codigoReservacion: true,
            fechaInicio: true,
            fechaFin: true,
            numDias: true,
            costoChofer: true,
            total: true,
            estado: true,
            cliente: {
              select: {
                nombre: true,
                apellidos: true,
              },
            },
            vehiculo: {
              select: {
                marca: true,
                modelo: true,
                placas: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: [{ estado: 'asc' }, { nombre: 'asc' }],
    });

    const formatted = choferes.map((c) => {
      const asignacionesActivas = c.reservaciones.filter((r) => r.estado !== 'CANCELADA');
      const ingresosChofer = asignacionesActivas.reduce((acc, r) => acc + (r.costoChofer || 0), 0);
      const comisionEstimada = ingresosChofer * ((c.comisionPorcentaje || 0) / 100);

      return {
        ...c,
        asignacionesRegistradas: asignacionesActivas.length,
        ingresosChofer,
        comisionEstimada,
        reservaciones: c.reservaciones.map((r) => ({
          id: r.id,
          codigoReservacion: r.codigoReservacion,
          fechaInicio: r.fechaInicio,
          fechaFin: r.fechaFin,
          numDias: r.numDias,
          costoChofer: r.costoChofer,
          total: r.total,
          estado: r.estado,
          clienteNombre: r.cliente ? `${r.cliente.nombre} ${r.cliente.apellidos}` : 'Cliente KEYMOTORS',
          vehiculoNombre: r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : 'Unidad KEYMOTORS',
          vehiculoPlacas: r.vehiculo?.placas || '',
        })),
      };
    });

    res.json({ success: true, data: formatted });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar la plantilla de choferes',
      error: error.message,
    });
  }
});

// 2. Registrar Chofer Interno en BD (Solo ADMIN - Sin cuenta de usuario)
router.post('/', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const data = req.body;

    if (!data.nombre?.trim() || !data.apellidos?.trim() || !data.telefono?.trim() || !data.numeroLicencia?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Nombre, apellidos, teléfono y número de licencia son obligatorios.',
      });
      return;
    }

    const licenciaClean = String(data.numeroLicencia).trim().toUpperCase();
    const existente = await prisma.chofer.findUnique({ where: { numeroLicencia: licenciaClean } });
    if (existente) {
      res.status(409).json({
        success: false,
        message: `Ya existe un chofer registrado con el número de licencia ${licenciaClean}.`,
      });
      return;
    }

    const slugNombre = String(data.nombre)
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '.');

    const estadoInicial = ESTADOS_VALIDOS.includes(data.estado) ? data.estado : 'DISPONIBLE';

    const nuevoChofer = await prisma.chofer.create({
      data: {
        nombre: String(data.nombre).trim(),
        apellidos: String(data.apellidos).trim(),
        telefono: String(data.telefono).trim(),
        email: data.email?.trim() || `${slugNombre}@keymotors-driver.internal`,
        numeroLicencia: licenciaClean,
        tipoLicencia: data.tipoLicencia?.trim() || 'Tipo E (Servicio de Transporte Ejecutivo)',
        vigenciaLicencia: data.vigenciaLicencia || '2028-12-31',
        fechaContratacion: data.fechaContratacion || new Date().toISOString().split('T')[0],
        estado: estadoInicial,
        tarifaPorDia: Number.isFinite(Number(data.tarifaPorDia)) ? Number(data.tarifaPorDia) : 650,
        comisionPorcentaje: Number.isFinite(Number(data.comisionPorcentaje))
          ? Number(data.comisionPorcentaje)
          : 15,
        totalServicios: Number.isFinite(Number(data.totalServicios))
          ? Math.max(0, parseInt(data.totalServicios))
          : 0,
        observaciones: data.observaciones ? String(data.observaciones).trim() : null,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Chofer registrado exitosamente en la base de datos',
      data: nuevoChofer,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar chofer',
      error: error.message,
    });
  }
});

// 3. Actualizar expediente completo del Chofer (Solo ADMIN)
router.put('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: 'ID de chofer inválido' });
      return;
    }

    const actual = await prisma.chofer.findUnique({ where: { id } });
    if (!actual) {
      res.status(404).json({ success: false, message: 'Chofer no encontrado' });
      return;
    }

    const data = req.body;
    if (data.numeroLicencia) {
      const licClean = String(data.numeroLicencia).trim().toUpperCase();
      if (licClean !== actual.numeroLicencia) {
        const dup = await prisma.chofer.findUnique({ where: { numeroLicencia: licClean } });
        if (dup) {
          res.status(409).json({
            success: false,
            message: `La licencia ${licClean} ya está asignada a otro operador.`,
          });
          return;
        }
      }
    }

    const actualizado = await prisma.chofer.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined ? { nombre: String(data.nombre).trim() } : {}),
        ...(data.apellidos !== undefined ? { apellidos: String(data.apellidos).trim() } : {}),
        ...(data.telefono !== undefined ? { telefono: String(data.telefono).trim() } : {}),
        ...(data.email !== undefined ? { email: String(data.email).trim() } : {}),
        ...(data.numeroLicencia !== undefined
          ? { numeroLicencia: String(data.numeroLicencia).trim().toUpperCase() }
          : {}),
        ...(data.tipoLicencia !== undefined ? { tipoLicencia: String(data.tipoLicencia).trim() } : {}),
        ...(data.vigenciaLicencia !== undefined ? { vigenciaLicencia: String(data.vigenciaLicencia) } : {}),
        ...(data.fechaContratacion !== undefined ? { fechaContratacion: String(data.fechaContratacion) } : {}),
        ...(data.estado && ESTADOS_VALIDOS.includes(data.estado) ? { estado: data.estado } : {}),
        ...(data.tarifaPorDia !== undefined && Number.isFinite(Number(data.tarifaPorDia))
          ? { tarifaPorDia: Number(data.tarifaPorDia) }
          : {}),
        ...(data.comisionPorcentaje !== undefined && Number.isFinite(Number(data.comisionPorcentaje))
          ? { comisionPorcentaje: Number(data.comisionPorcentaje) }
          : {}),
        ...(data.totalServicios !== undefined && Number.isFinite(Number(data.totalServicios))
          ? { totalServicios: Math.max(0, parseInt(data.totalServicios)) }
          : {}),
        ...(data.observaciones !== undefined
          ? { observaciones: data.observaciones ? String(data.observaciones).trim() : null }
          : {}),
      },
    });

    res.json({
      success: true,
      message: 'Expediente del chofer actualizado',
      data: actualizado,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar expediente del chofer',
      error: error.message,
    });
  }
});

// 4. Cambiar Estado Operativo del Chofer (Solo ADMIN)
router.patch('/:id/estado', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { estado } = req.body;

    if (!ESTADOS_VALIDOS.includes(estado)) {
      res.status(400).json({ success: false, message: 'Estado operativo inválido' });
      return;
    }

    const actualizado = await prisma.chofer.update({
      where: { id },
      data: { estado },
    });

    res.json({
      success: true,
      message: `Estado operativo actualizado a ${estado}`,
      data: actualizado,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado del chofer',
      error: error.message,
    });
  }
});

// 5. Eliminar registro de Chofer si no tiene contratos asociados (Solo ADMIN)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const count = await prisma.reservacion.count({ where: { choferId: id } });
    if (count > 0) {
      res.status(409).json({
        success: false,
        message: 'Este operador tiene reservaciones asociadas en el historial. Cámbialo a estado INACTIVO para conservar la integridad contable.',
      });
      return;
    }

    await prisma.chofer.delete({ where: { id } });
    res.json({ success: true, message: 'Registro de chofer eliminado' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al eliminar chofer',
      error: error.message,
    });
  }
});

export default router;
