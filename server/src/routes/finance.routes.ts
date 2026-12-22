import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticateToken, AuthRequest, requireAdmin } from '../middlewares/auth.middleware.js';

const router = Router();
const prisma = new PrismaClient();

const CATEGORIAS_VALIDAS = [
  'GASOLINA',
  'MANTENIMIENTO',
  'REPARACION',
  'SEGURO',
  'SUELDO_CHOFER',
  'COMISION',
  'LAVADO',
  'OTRO',
];

const METODOS_PAGO = ['TRANSFERENCIA', 'TARJETA', 'EFECTIVO'];

// 1. Resumen Financiero Gerencial Completo (Ingresos + Gastos + Libro Mayor Real)
router.get('/resumen', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  try {
    const [reservaciones, gastos] = await Promise.all([
      prisma.reservacion.findMany({
        where: { estado: { notIn: ['CANCELADA'] } },
        include: {
          cliente: { select: { nombre: true, apellidos: true } },
          vehiculo: { select: { id: true, marca: true, modelo: true, placas: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.gasto.findMany({
        include: {
          vehiculo: { select: { id: true, marca: true, modelo: true, placas: true } },
        },
        orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
      }),
    ]);

    const ingresosTotales = reservaciones.reduce((sum, r) => sum + (r.total || 0), 0);
    const gastosTotales = gastos.reduce((sum, g) => sum + (g.importe || 0), 0);
    const gananciaNeta = ingresosTotales - gastosTotales;
    const margenNeto =
      ingresosTotales > 0 ? Number(((gananciaNeta / ingresosTotales) * 100).toFixed(1)) : 0;

    // Desglose por categoría de gasto
    const mapaCategorias: Record<string, { categoria: string; total: number; cantidad: number }> = {};
    for (const g of gastos) {
      const cat = g.categoria || 'OTRO';
      if (!mapaCategorias[cat]) {
        mapaCategorias[cat] = { categoria: cat, total: 0, cantidad: 0 };
      }
      mapaCategorias[cat].total += g.importe || 0;
      mapaCategorias[cat].cantidad += 1;
    }
    const gastosPorCategoria = Object.values(mapaCategorias).sort((a, b) => b.total - a.total);

    // Libro Mayor unificado (Ingresos y Egresos reales)
    const ingresosFormateados = reservaciones.map((r) => ({
      id: `ING-${r.id}`,
      registroId: r.id,
      tipo: 'INGRESO' as const,
      referencia: r.codigoReservacion,
      categoria: 'RENTA_VEHICULO',
      concepto: `Contrato ${r.codigoReservacion} — ${
        r.cliente ? `${r.cliente.nombre} ${r.cliente.apellidos}` : 'Cliente'
      }`,
      unidad: r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo} (${r.vehiculo.placas})` : 'Flotilla',
      metodoPago: 'CONTRATO',
      estado: r.estado,
      fecha: r.fechaInicio || r.createdAt.toISOString().slice(0, 10),
      importe: r.total || 0,
    }));

    const egresosFormateados = gastos.map((g) => ({
      id: `EGR-${g.id}`,
      registroId: g.id,
      tipo: 'EGRESO' as const,
      referencia: `POL-${String(g.id).padStart(4, '0')}`,
      categoria: g.categoria,
      concepto: g.descripcion,
      unidad: g.vehiculo
        ? `${g.vehiculo.marca} ${g.vehiculo.modelo} (${g.vehiculo.placas})`
        : 'Operación General',
      metodoPago: g.metodoPago,
      proveedor: g.proveedor || '',
      estado: 'REGISTRADO',
      fecha: g.fecha,
      importe: g.importe || 0,
    }));

    const movimientos = [...ingresosFormateados, ...egresosFormateados].sort((a, b) =>
      String(b.fecha).localeCompare(String(a.fecha))
    );

    res.json({
      success: true,
      data: {
        ingresosTotales,
        gastosTotales,
        gananciaNeta,
        margenNeto,
        totalReservaciones: reservaciones.length,
        totalGastosRegistrados: gastos.length,
        ticketPromedioIngreso:
          reservaciones.length > 0 ? Math.round(ingresosTotales / reservaciones.length) : 0,
        gastoPromedio: gastos.length > 0 ? Math.round(gastosTotales / gastos.length) : 0,
        gastosPorCategoria,
        gastos,
        ingresos: ingresosFormateados,
        movimientos,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al calcular estado financiero',
      error: error.message,
    });
  }
});

// 1b. Ingresos, costos y utilidad neta detallada por cada vehículo de la flotilla
router.get('/ingresos-vehiculos', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  try {
    const vehiculosRaw = await prisma.vehiculo.findMany({
      include: {
        reservaciones: {
          where: { estado: { notIn: ['CANCELADA'] } },
          include: {
            cliente: { select: { nombre: true, apellidos: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        gastos: {
          orderBy: { fecha: 'desc' },
        },
        mantenimientos: {
          orderBy: { fecha: 'desc' },
        },
      },
      orderBy: { id: 'asc' },
    });

    const vehiculos = vehiculosRaw
      .map((v) => {
        const ingresosTotales = v.reservaciones.reduce((sum, r) => sum + (r.total || 0), 0);
        const totalRentas = v.reservaciones.length;
        const diasRentados = v.reservaciones.reduce((sum, r) => sum + (r.numDias || 1), 0);
        const rentasActivas = v.reservaciones.filter((r) =>
          ['CONFIRMADA', 'PREPARACION', 'EN_CURSO'].includes(r.estado)
        ).length;
        const rentasFinalizadas = v.reservaciones.filter((r) => r.estado === 'FINALIZADA').length;
        const gastosDirectos = v.gastos.reduce((sum, g) => sum + (g.importe || 0), 0);
        const costoMantenimientos = v.mantenimientos.reduce((sum, m) => sum + (m.costo || 0), 0);
        const egresosTotales = gastosDirectos + costoMantenimientos;
        const utilidadNeta = ingresosTotales - egresosTotales;
        const margenNeto =
          ingresosTotales > 0 ? Number(((utilidadNeta / ingresosTotales) * 100).toFixed(1)) : 0;
        const ticketPromedio = totalRentas > 0 ? Math.round(ingresosTotales / totalRentas) : 0;

        return {
          id: v.id,
          marca: v.marca,
          modelo: v.modelo,
          anio: v.anio,
          placas: v.placas,
          estado: v.estado,
          kilometraje: v.kilometraje,
          imagenPrincipal: v.imagenPrincipal,
          ingresosTotales,
          totalRentas,
          diasRentados,
          rentasActivas,
          rentasFinalizadas,
          gastosDirectos,
          costoMantenimientos,
          egresosTotales,
          utilidadNeta,
          margenNeto,
          ticketPromedio,
          totalMantenimientos: v.mantenimientos.length,
          participacionPct: 0,
          ultimasRentas: v.reservaciones.map((r) => ({
            id: r.id,
            codigoReservacion: r.codigoReservacion,
            fechaInicio: r.fechaInicio,
            fechaFin: r.fechaFin,
            numDias: r.numDias,
            total: r.total,
            estado: r.estado,
            clienteNombre: r.cliente
              ? `${r.cliente.nombre} ${r.cliente.apellidos}`.trim()
              : 'Cliente KEYMOTORS',
          })),
          ultimosMantenimientos: v.mantenimientos.map((m) => ({
            id: m.id,
            tipo: m.tipo,
            fecha: m.fecha,
            costo: m.costo,
            taller: m.taller,
            estado: m.estado,
            descripcion: m.descripcion,
          })),
          ultimosGastos: v.gastos.map((g) => ({
            id: g.id,
            categoria: g.categoria,
            fecha: g.fecha,
            importe: g.importe,
            descripcion: g.descripcion,
            proveedor: g.proveedor || '',
            metodoPago: g.metodoPago,
          })),
        };
      })
      .sort((a, b) => b.ingresosTotales - a.ingresosTotales);

    const totalIngresosFlotilla = vehiculos.reduce((sum, v) => sum + v.ingresosTotales, 0);
    const totalEgresosFlotilla = vehiculos.reduce((sum, v) => sum + v.egresosTotales, 0);
    const totalUtilidadFlotilla = totalIngresosFlotilla - totalEgresosFlotilla;
    const margenGlobal =
      totalIngresosFlotilla > 0
        ? Number(((totalUtilidadFlotilla / totalIngresosFlotilla) * 100).toFixed(1))
        : 0;
    const totalRentasFlotilla = vehiculos.reduce((sum, v) => sum + v.totalRentas, 0);

    const vehiculosConParticipacion = vehiculos.map((v) => ({
      ...v,
      participacionPct:
        totalIngresosFlotilla > 0
          ? Number(((v.ingresosTotales / totalIngresosFlotilla) * 100).toFixed(1))
          : 0,
    }));

    const topVeh = vehiculosConParticipacion[0];

    res.json({
      success: true,
      data: {
        resumen: {
          totalIngresosFlotilla,
          totalEgresosFlotilla,
          totalUtilidadFlotilla,
          margenGlobal,
          totalRentasFlotilla,
          vehiculoTop:
            topVeh && topVeh.ingresosTotales > 0
              ? {
                  id: topVeh.id,
                  nombre: `${topVeh.marca} ${topVeh.modelo}`,
                  placas: topVeh.placas,
                  ingresosTotales: topVeh.ingresosTotales,
                }
              : null,
        },
        vehiculos: vehiculosConParticipacion,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al calcular ingresos por vehículo',
      error: error.message,
    });
  }
});

// 2. Listado de Gastos Operativos Reales
router.get('/gastos', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  try {
    const gastos = await prisma.gasto.findMany({
      include: {
        vehiculo: { select: { id: true, marca: true, modelo: true, placas: true } },
      },
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
    });
    res.json({ success: true, data: gastos });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar gastos operativos',
      error: error.message,
    });
  }
});

// 3. Registrar Nuevo Gasto Operativo en BD (Solo ADMIN)
router.post('/gastos', authenticateToken, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  try {
    const { vehiculoId, categoria, importe, fecha, descripcion, metodoPago, proveedor } = req.body;

    const monto = parseFloat(importe);
    if (!descripcion?.trim() || !Number.isFinite(monto) || monto <= 0) {
      res.status(400).json({
        success: false,
        message: 'La descripción y un importe mayor a $0 MXN son obligatorios.',
      });
      return;
    }

    const catValida = CATEGORIAS_VALIDAS.includes(categoria) ? categoria : 'OTRO';
    const metodoValido = METODOS_PAGO.includes(metodoPago) ? metodoPago : 'TRANSFERENCIA';

    const nuevoGasto = await prisma.gasto.create({
      data: {
        vehiculoId: vehiculoId ? parseInt(vehiculoId) : null,
        categoria: catValida,
        importe: monto,
        fecha: fecha || new Date().toISOString().split('T')[0],
        descripcion: String(descripcion).trim(),
        metodoPago: metodoValido,
        proveedor: proveedor ? String(proveedor).trim() : null,
        registradoPor: req.user?.email || 'Admin',
      },
      include: {
        vehiculo: { select: { id: true, marca: true, modelo: true, placas: true } },
      },
    });

    res.status(201).json({
      success: true,
      message: 'Póliza de gasto registrada en base de datos',
      data: nuevoGasto,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar gasto',
      error: error.message,
    });
  }
});

// 4. Editar Póliza de Gasto Existente (Solo ADMIN)
router.put('/gastos/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ success: false, message: 'ID de gasto inválido' });
      return;
    }

    const existente = await prisma.gasto.findUnique({ where: { id } });
    if (!existente) {
      res.status(404).json({ success: false, message: 'Póliza de gasto no encontrada' });
      return;
    }

    const { vehiculoId, categoria, importe, fecha, descripcion, metodoPago, proveedor } = req.body;
    const monto = importe !== undefined ? parseFloat(importe) : existente.importe;

    const actualizado = await prisma.gasto.update({
      where: { id },
      data: {
        vehiculoId: vehiculoId === '' || vehiculoId === null ? null : vehiculoId ? parseInt(vehiculoId) : existente.vehiculoId,
        ...(categoria && CATEGORIAS_VALIDAS.includes(categoria) ? { categoria } : {}),
        ...(Number.isFinite(monto) && monto > 0 ? { importe: monto } : {}),
        ...(fecha ? { fecha: String(fecha) } : {}),
        ...(descripcion ? { descripcion: String(descripcion).trim() } : {}),
        ...(metodoPago && METODOS_PAGO.includes(metodoPago) ? { metodoPago } : {}),
        ...(proveedor !== undefined ? { proveedor: proveedor ? String(proveedor).trim() : null } : {}),
      },
      include: {
        vehiculo: { select: { id: true, marca: true, modelo: true, placas: true } },
      },
    });

    res.json({
      success: true,
      message: 'Póliza de gasto actualizada',
      data: actualizado,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar gasto',
      error: error.message,
    });
  }
});

// 5. Eliminar Póliza de Gasto (Solo ADMIN)
router.delete('/gastos/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    await prisma.gasto.delete({ where: { id } });
    res.json({ success: true, message: 'Póliza de gasto eliminada correctamente' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al eliminar póliza de gasto',
      error: error.message,
    });
  }
});

export default router;
