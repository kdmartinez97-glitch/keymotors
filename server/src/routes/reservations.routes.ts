import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthRequest, requireAdmin } from '../middlewares/auth.middleware.js';
import { calcularPuntosPorRenta, sincronizarPuntosCliente } from '../utils/points.js';
import {
  getWhatsAppConfigStatus,
  updateWhatsAppConfig,
  sendAdminWhatsAppAlert,
  notifyAdminNewReservation,
} from '../utils/whatsappNotify.js';

const router = Router();
const prisma = new PrismaClient();

const TARIFA_12_HORAS = 900;
const TARIFA_24_HORAS = 1200;
const TARIFA_HORA_EXTRA = 100;
const TARIFA_CHOFER_DIA = 650;
const TARIFA_SEGURO_PREMIUM_DIA = 250;
const TARIFA_GPS_DIA = 80;
const TARIFA_SILLA_BEBE = 150;
const TARIFA_TANQUE_LLENO = 1200;
const TARIFA_KM_ILIMITADO_DIA = 300;

const ESTADOS_VALIDOS = [
  'PENDIENTE',
  'EN_REVISION',
  'CONFIRMADA',
  'PREPARACION',
  'EN_CURSO',
  'FINALIZADA',
  'CANCELADA',
];

// 1. Obtener Reservaciones Reales (Clientes ven solo las suyas; Admin ve todas)
router.get('/', authenticateToken, async (req: AuthRequest, res): Promise<void> => {
  try {
    const user = req.user;
    let whereClause = {};

    if (user?.role === 'CLIENTE') {
      const cliente = await prisma.cliente.findUnique({ where: { usuarioId: user.id } });
      if (!cliente) {
        res.json({ success: true, data: [] });
        return;
      }
      whereClause = { clienteId: cliente.id };
    }

    const reservaciones = await prisma.reservacion.findMany({
      where: whereClause,
      include: {
        vehiculo: true,
        chofer: true,
        cliente: {
          include: {
            usuario: {
              select: {
                email: true,
                status: true,
              },
            },
          },
        },
        pagos: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = reservaciones.map((r) => {
      let parsedExtras = {};
      try {
        parsedExtras =
          typeof r.serviciosAdicionales === 'string'
            ? JSON.parse(r.serviciosAdicionales || '{}')
            : r.serviciosAdicionales || {};
      } catch {
        parsedExtras = {};
      }

      return {
        ...r,
        serviciosAdicionalesObj: parsedExtras,
        puntosGenerados: calcularPuntosPorRenta(r.total, r.estado),
      };
    });

    res.json({ success: true, data: formatted });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar reservaciones',
      error: error.message,
    });
  }
});

// 1b. Estado, configuración y prueba de alertas WhatsApp del Administrador
router.get('/whatsapp/status', authenticateToken, requireAdmin, (_req, res): void => {
  res.json({ success: true, data: getWhatsAppConfigStatus() });
});

router.put('/whatsapp/config', authenticateToken, requireAdmin, (req, res): void => {
  const { phone, callmebotApiKey } = req.body || {};
  const data = updateWhatsAppConfig({
    phone: typeof phone === 'string' ? phone : undefined,
    callmebotApiKey: typeof callmebotApiKey === 'string' ? callmebotApiKey : undefined,
  });
  res.json({
    success: true,
    message: 'Configuración de alertas WhatsApp actualizada.',
    data,
  });
});

router.post('/whatsapp/test', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const status = getWhatsAppConfigStatus();
  const displayPhone = `+${status.phone}`;
  const testMsg = [
    '🔔 *PRUEBA DE ALERTA — KEYMOTORS*',
    '',
    `Las notificaciones automáticas de nuevas reservaciones están activas para este número (${displayPhone}).`,
    '',
    `Panel Admin: ${clientUrl}/admin`,
  ].join('\n');

  const result = await sendAdminWhatsAppAlert(testMsg);
  res.json({
    success: result.sent,
    provider: result.provider,
    message: result.detail,
    data: getWhatsAppConfigStatus(),
  });
});

// 2. Crear Reservación (Tanto desde Portal de Cliente como desde Panel Administrativo)
router.post('/', authenticateToken, async (req: AuthRequest, res): Promise<void> => {
  try {
    const user = req.user;
    const {
      clienteId: bodyClienteId,
      vehiculoId,
      choferId,
      fechaInicio,
      fechaFin,
      tipoTarifa,
      horasExtra,
      lugarRecogida,
      lugarDevolucion,
      conChofer,
      serviciosAdicionales,
      codigoCupon,
      notasCliente,
      estadoInicial,
    } = req.body;

    const es12Horas = tipoTarifa === '12H';
    const fechaFinFinal = es12Horas ? (fechaFin || fechaInicio) : fechaFin;

    if (!vehiculoId || !fechaInicio || !fechaFinFinal) {
      res.status(400).json({
        success: false,
        message: 'Vehículo, fecha de inicio y fecha de devolución son obligatorios.',
      });
      return;
    }

    // Determinar cliente objetivo
    let cliente = null;
    if (user?.role === 'ADMIN' && bodyClienteId) {
      cliente = await prisma.cliente.findUnique({ where: { id: parseInt(bodyClienteId) } });
    } else {
      cliente = await prisma.cliente.findUnique({ where: { usuarioId: user?.id } });
    }

    if (!cliente) {
      res.status(404).json({
        success: false,
        message: 'Selecciona un cliente registrado válido para generar el contrato.',
      });
      return;
    }

    // Obtener vehículo oficial
    const vehiculo = await prisma.vehiculo.findUnique({ where: { id: parseInt(vehiculoId) } });
    if (!vehiculo) {
      res.status(404).json({ success: false, message: 'Vehículo no disponible o inexistente' });
      return;
    }

    if (vehiculo.estado !== 'DISPONIBLE') {
      const etiquetasEstado: Record<string, string> = {
        EN_USO: 'en renta actualmente',
        RESERVADO: 'reservado por otro contrato',
        MANTENIMIENTO: 'en mantenimiento preventivo',
        FUERA_SERVICIO: 'fuera de servicio',
      };
      res.status(409).json({
        success: false,
        message: `El vehículo ${vehiculo.marca} ${vehiculo.modelo} no está disponible (${etiquetasEstado[vehiculo.estado] || vehiculo.estado}). Por favor selecciona otra unidad disponible.`
      });
      return;
    }

    // Validar disponibilidad de fechas (Evitar traslape en rentas activas/confirmadas)
    const conflicto = await prisma.reservacion.findFirst({
      where: {
        vehiculoId: vehiculo.id,
        estado: { in: ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'] },
        AND: [{ fechaInicio: { lte: fechaFinFinal } }, { fechaFin: { gte: fechaInicio } }],
      },
    });

    if (conflicto) {
      res.status(409).json({
        success: false,
        message: `La unidad ${vehiculo.marca} ${vehiculo.modelo} ya tiene el contrato activo ${conflicto.codigoReservacion} del ${conflicto.fechaInicio} al ${conflicto.fechaFin}.`,
      });
      return;
    }

    // Calcular días y tarifas reales del vehículo (default 12 hrs: $900 | 24 hrs: $1,200 | hora extra: $100)
    const tarifa12Veh = Number.isFinite(Number(vehiculo.precio12Horas))
      ? Number(vehiculo.precio12Horas)
      : TARIFA_12_HORAS;
    const tarifa24Veh = Number.isFinite(Number(vehiculo.precioPorDia))
      ? Number(vehiculo.precioPorDia)
      : TARIFA_24_HORAS;
    const tarifaHoraExtraVeh = Number.isFinite(Number(vehiculo.precioHoraExtra))
      ? Number(vehiculo.precioHoraExtra)
      : TARIFA_HORA_EXTRA;

    const dIni = new Date(fechaInicio);
    const dFin = new Date(fechaFinFinal);
    const diff = dFin.getTime() - dIni.getTime();
    const numDias = es12Horas ? 1 : Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    const precioDiaAplicado = es12Horas ? tarifa12Veh : tarifa24Veh;
    const horasExtraSafe = Math.max(0, Math.min(24, parseInt(String(horasExtra || 0), 10) || 0));
    const costoHorasExtra = horasExtraSafe * tarifaHoraExtraVeh;

    // Servicio de chofer deshabilitado globalmente
    const choferAsignadoId: number | null = null;
    const costoChofer = 0;

    // Tarifas backend inalterables según la configuración del vehículo
    const precioBase = es12Horas ? tarifa12Veh : tarifa24Veh * numDias;

    let costoAdicionales = 0;
    const adicionalesObj = serviciosAdicionales || {};
    if (adicionalesObj.seguroPremium) costoAdicionales += TARIFA_SEGURO_PREMIUM_DIA * numDias;
    if (adicionalesObj.gps) costoAdicionales += TARIFA_GPS_DIA * numDias;
    if (adicionalesObj.sillaBebe) costoAdicionales += TARIFA_SILLA_BEBE;
    if (adicionalesObj.tanqueLleno) costoAdicionales += TARIFA_TANQUE_LLENO;
    if (adicionalesObj.kilometrajeIlimitado) costoAdicionales += TARIFA_KM_ILIMITADO_DIA * numDias;

    const subtotal = precioBase + costoHorasExtra + costoChofer + costoAdicionales;

    // Cupones promocionales
    let porcentajeDescuento = 0;
    if (codigoCupon) {
      const codeClean = String(codigoCupon).trim().toUpperCase();
      const promo = await prisma.promocion.findUnique({ where: { codigoCupon: codeClean } });
      if (promo && promo.activo) {
        porcentajeDescuento = promo.porcentajeDescuento;
      }
    }

    const descuento = subtotal * porcentajeDescuento;
    const total = subtotal - descuento;
    const depositoRequerido = vehiculo.depositoGarantia;

    const estadoContrato =
      user?.role === 'ADMIN' && ESTADOS_VALIDOS.includes(estadoInicial)
        ? estadoInicial
        : 'PENDIENTE';

    // Generar código único KM-2026-XXXX
    const randomCode = 'KM-2026-' + Math.floor(1000 + Math.random() * 9000);

    const nuevaReservacion = await prisma.reservacion.create({
      data: {
        codigoReservacion: randomCode,
        clienteId: cliente.id,
        vehiculoId: vehiculo.id,
        choferId: choferAsignadoId,
        fechaInicio,
        fechaFin: fechaFinFinal,
        lugarRecogida: lugarRecogida || 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
        lugarDevolucion: lugarDevolucion || 'Oficina Central KEYMOTORS (Centro, Tlaxcoapan, Hgo.)',
        conChofer: false,
        numDias,
        precioDia: precioDiaAplicado,
        costoChofer,
        serviciosAdicionales: JSON.stringify({
          ...adicionalesObj,
          tipoTarifa: es12Horas ? '12H' : '24H',
          horasExtra: horasExtraSafe,
          tarifaHoraExtra: tarifaHoraExtraVeh,
          costoHorasExtra,
        }),
        subtotal,
        descuento,
        total,
        depositoRequerido,
        estado: estadoContrato,
        notasCliente: notasCliente ? String(notasCliente).trim() : null,
      },
      include: {
        vehiculo: true,
        chofer: true,
        cliente: true,
      },
    });

    // Sincronizar estado de vehículo y chofer según estado inicial del contrato
    if (estadoContrato === 'EN_CURSO') {
      await prisma.vehiculo.update({ where: { id: vehiculo.id }, data: { estado: 'EN_USO' } });
      if (choferAsignadoId) {
        await prisma.chofer.update({ where: { id: choferAsignadoId }, data: { estado: 'ASIGNADO' } });
      }
    } else if (estadoContrato === 'CONFIRMADA') {
      await prisma.vehiculo.update({ where: { id: vehiculo.id }, data: { estado: 'RESERVADO' } });
    }

    const puntosActualizados = await sincronizarPuntosCliente(prisma, cliente.id);

    // Disparar alerta automática por WhatsApp al administrador (no bloquea la respuesta)
    void notifyAdminNewReservation(nuevaReservacion);

    res.status(201).json({
      success: true,
      message: 'Contrato de reservación registrado exitosamente',
      puntosAcumulados: puntosActualizados,
      data: nuevaReservacion,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al procesar reservación',
      error: error.message,
    });
  }
});

// 3. Cambiar Estatus de Reservación y sincronizar unidad, chofer y puntos (ADMIN o Cancelación CLIENTE)
router.patch('/:id/estado', authenticateToken, async (req: AuthRequest, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { nuevoEstado, motivo } = req.body;
    const user = req.user;

    if (!ESTADOS_VALIDOS.includes(nuevoEstado)) {
      res.status(400).json({ success: false, message: 'Estado de reservación inválido' });
      return;
    }

    const resActual = await prisma.reservacion.findUnique({ where: { id } });
    if (!resActual) {
      res.status(404).json({ success: false, message: 'Reservación no encontrada' });
      return;
    }

    // Si es cliente, solo puede cancelar y si no está en curso o finalizada
    if (user?.role === 'CLIENTE') {
      if (nuevoEstado !== 'CANCELADA') {
        res.status(403).json({ success: false, message: 'Operación no permitida para el cliente' });
        return;
      }
      if (resActual.estado === 'EN_CURSO' || resActual.estado === 'FINALIZADA') {
        res.status(400).json({
          success: false,
          message: 'No se puede cancelar una renta activa o ya concluida',
        });
        return;
      }
    }

    const actualizada = await prisma.reservacion.update({
      where: { id },
      data: {
        estado: nuevoEstado,
        ...(motivo !== undefined ? { motivoCancelacion: motivo } : {}),
      },
      include: {
        vehiculo: true,
        chofer: true,
        cliente: true,
      },
    });

    // Sincronizar disponibilidad física del vehículo y del chofer
    if (nuevoEstado === 'CONFIRMADA' || nuevoEstado === 'PREPARACION') {
      await prisma.vehiculo.update({
        where: { id: resActual.vehiculoId },
        data: { estado: 'RESERVADO' },
      });
    } else if (nuevoEstado === 'EN_CURSO') {
      await prisma.vehiculo.update({
        where: { id: resActual.vehiculoId },
        data: { estado: 'EN_USO' },
      });
      if (resActual.choferId) {
        await prisma.chofer.update({
          where: { id: resActual.choferId },
          data: { estado: 'ASIGNADO' },
        });
      }
    } else if (nuevoEstado === 'FINALIZADA' || nuevoEstado === 'CANCELADA') {
      await prisma.vehiculo.update({
        where: { id: resActual.vehiculoId },
        data: { estado: 'DISPONIBLE' },
      });
      if (resActual.choferId) {
        await prisma.chofer.update({
          where: { id: resActual.choferId },
          data: { estado: 'DISPONIBLE' },
        });
      }
    }

    const puntosActualizados = await sincronizarPuntosCliente(prisma, resActual.clienteId);

    res.json({
      success: true,
      message: `Reservación actualizada a ${nuevoEstado}`,
      puntosAcumulados: puntosActualizados,
      data: actualizada,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al cambiar estatus',
      error: error.message,
    });
  }
});

// 4. Asignar o cambiar chofer ejecutivo en una reservación (Solo ADMIN)
router.patch('/:id/chofer', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { choferId } = req.body;

    const resActual = await prisma.reservacion.findUnique({ where: { id } });
    if (!resActual) {
      res.status(404).json({ success: false, message: 'Reservación no encontrada' });
      return;
    }

    const parsedChoferId = choferId ? parseInt(choferId) : null;
    const actualizada = await prisma.reservacion.update({
      where: { id },
      data: {
        choferId: parsedChoferId,
        conChofer: Boolean(parsedChoferId) || resActual.conChofer,
      },
      include: {
        vehiculo: true,
        chofer: true,
        cliente: true,
      },
    });

    res.json({
      success: true,
      message: parsedChoferId ? 'Chofer ejecutivo asignado al contrato' : 'Asignación de chofer removida',
      data: actualizada,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al asignar chofer',
      error: error.message,
    });
  }
});

export default router;
