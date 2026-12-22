import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { authenticateToken, requireAdmin } from '../middlewares/auth.middleware.js';
import { calcularPuntosPorRenta } from '../utils/points.js';

const router = Router();
const prisma = new PrismaClient();

// 1. Listar todos los clientes registrados con puntos reales acumulados por rentas (Solo ADMIN)
router.get('/', authenticateToken, requireAdmin, async (_req, res): Promise<void> => {
  try {
    const clientes = await prisma.cliente.findMany({
      include: {
        usuario: {
          select: {
            id: true,
            email: true,
            status: true,
            createdAt: true,
          },
        },
        reservaciones: {
          select: {
            id: true,
            codigoReservacion: true,
            fechaInicio: true,
            fechaFin: true,
            numDias: true,
            total: true,
            estado: true,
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
    });

    const formatted = await Promise.all(
      clientes.map(async (c) => {
        const rentasEfectivas = c.reservaciones.filter((r) => r.estado !== 'CANCELADA');
        const totalGastado = rentasEfectivas.reduce((acc, r) => acc + (r.total || 0), 0);
        const diasRentados = rentasEfectivas.reduce((acc, r) => acc + (r.numDias || 1), 0);
        const puntosAcumulados = c.reservaciones.reduce(
          (acc, r) => acc + calcularPuntosPorRenta(r.total, r.estado),
          0
        );

        // Mantener sincronizado el campo puntosFidelidad en BD con las rentas reales
        if (c.puntosFidelidad !== puntosAcumulados) {
          await prisma.cliente.update({
            where: { id: c.id },
            data: { puntosFidelidad: puntosAcumulados },
          });
        }

        return {
          id: c.id,
          usuarioId: c.usuarioId,
          nombre: c.nombre,
          apellidos: c.apellidos,
          email: c.usuario?.email || '',
          status: c.usuario?.status || 'ACTIVO',
          telefono: c.telefono,
          direccion: c.direccion || '',
          ciudad: c.ciudad || '',
          documentoIdentidad: c.documentoIdentidad || '',
          licenciaConducir: c.licenciaConducir || '',
          fotoCredencial: c.fotoCredencial || null,
          fotoLicencia: c.fotoLicencia || null,
          puntosFidelidad: puntosAcumulados,
          fechaRegistro: c.fechaRegistro,
          totalReservaciones: c.reservaciones.length,
          rentasEfectivas: rentasEfectivas.length,
          diasRentados,
          totalGastado,
          reservaciones: c.reservaciones.map((r) => ({
            id: r.id,
            codigoReservacion: r.codigoReservacion,
            fechaInicio: r.fechaInicio,
            fechaFin: r.fechaFin,
            numDias: r.numDias,
            total: r.total,
            estado: r.estado,
            puntosGanados: calcularPuntosPorRenta(r.total, r.estado),
            vehiculoNombre: r.vehiculo ? `${r.vehiculo.marca} ${r.vehiculo.modelo}` : undefined,
            vehiculoPlacas: r.vehiculo?.placas,
          })),
        };
      })
    );

    // Ordenar por defecto: el cliente que más puntos y rentas acumula aparece primero
    formatted.sort((a, b) => {
      if (b.puntosFidelidad !== a.puntosFidelidad) return b.puntosFidelidad - a.puntosFidelidad;
      if (b.rentasEfectivas !== a.rentasEfectivas) return b.rentasEfectivas - a.rentasEfectivas;
      return new Date(b.fechaRegistro).getTime() - new Date(a.fechaRegistro).getTime();
    });

    res.json({ success: true, data: formatted });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar clientes registrados',
      error: error.message,
    });
  }
});

// 2. Registrar nuevo cliente desde el panel administrativo (Solo ADMIN)
router.post('/', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const {
      nombre,
      apellidos,
      email,
      telefono,
      password,
      ciudad,
      direccion,
      documentoIdentidad,
      licenciaConducir,
    } = req.body;

    if (!nombre?.trim() || !apellidos?.trim() || !email?.trim() || !telefono?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Nombre, apellidos, correo electrónico y teléfono son obligatorios.',
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.usuario.findUnique({ where: { email: normalizedEmail } });
    if (existing) {
      res.status(409).json({
        success: false,
        message: 'Ya existe un usuario registrado con ese correo electrónico.',
      });
      return;
    }

    const rawPassword = password && String(password).trim().length >= 6 ? String(password).trim() : 'Cliente123!';
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const createdUser = await prisma.usuario.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        role: 'CLIENTE',
        status: 'ACTIVO',
        cliente: {
          create: {
            nombre: String(nombre).trim(),
            apellidos: String(apellidos).trim(),
            telefono: String(telefono).trim(),
            ciudad: ciudad ? String(ciudad).trim() : null,
            direccion: direccion ? String(direccion).trim() : null,
            documentoIdentidad: documentoIdentidad ? String(documentoIdentidad).trim() : null,
            licenciaConducir: licenciaConducir ? String(licenciaConducir).trim() : null,
            puntosFidelidad: 0,
          },
        },
      },
      include: { cliente: true },
    });

    res.status(201).json({
      success: true,
      message: 'Cliente registrado exitosamente',
      data: createdUser.cliente,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar el cliente',
      error: error.message,
    });
  }
});

// 3. Actualizar expediente de un cliente (Solo ADMIN)
router.put('/:id', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const clienteId = parseInt(req.params.id);
    if (isNaN(clienteId)) {
      res.status(400).json({ success: false, message: 'ID de cliente inválido' });
      return;
    }

    const existing = await prisma.cliente.findUnique({ where: { id: clienteId } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Cliente no encontrado' });
      return;
    }

    const {
      nombre,
      apellidos,
      telefono,
      ciudad,
      direccion,
      documentoIdentidad,
      licenciaConducir,
    } = req.body;

    const updated = await prisma.cliente.update({
      where: { id: clienteId },
      data: {
        ...(nombre !== undefined ? { nombre: String(nombre).trim() } : {}),
        ...(apellidos !== undefined ? { apellidos: String(apellidos).trim() } : {}),
        ...(telefono !== undefined ? { telefono: String(telefono).trim() } : {}),
        ...(ciudad !== undefined ? { ciudad: ciudad ? String(ciudad).trim() : null } : {}),
        ...(direccion !== undefined ? { direccion: direccion ? String(direccion).trim() : null } : {}),
        ...(documentoIdentidad !== undefined
          ? { documentoIdentidad: documentoIdentidad ? String(documentoIdentidad).trim() : null }
          : {}),
        ...(licenciaConducir !== undefined
          ? { licenciaConducir: licenciaConducir ? String(licenciaConducir).trim() : null }
          : {}),
      },
    });

    res.json({
      success: true,
      message: 'Expediente del cliente actualizado',
      data: updated,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar datos del cliente',
      error: error.message,
    });
  }
});

// 4. Activar o desactivar cuenta de un cliente (Solo ADMIN)
router.patch('/:id/estado', authenticateToken, requireAdmin, async (req, res): Promise<void> => {
  try {
    const clienteId = parseInt(req.params.id);
    const { status } = req.body;

    if (status !== 'ACTIVO' && status !== 'INACTIVO') {
      res.status(400).json({ success: false, message: 'Estado inválido' });
      return;
    }

    const cliente = await prisma.cliente.findUnique({ where: { id: clienteId } });
    if (!cliente) {
      res.status(404).json({ success: false, message: 'Cliente no encontrado' });
      return;
    }

    await prisma.usuario.update({
      where: { id: cliente.usuarioId },
      data: { status },
    });

    res.json({
      success: true,
      message: `Cuenta actualizada a ${status}`,
      data: { id: clienteId, status },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado del cliente',
      error: error.message,
    });
  }
});

export default router;
