import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { authenticateToken, AuthRequest } from '../middlewares/auth.middleware.js';
import { sincronizarPuntosCliente } from '../utils/points.js';

const router = Router();
const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'KEYMOTORS_ULTRA_SECURE_JWT_SECRET_2026_EXPERIENCES';

const documentsDir = path.resolve(process.cwd(), 'uploads', 'documents');
if (!fs.existsSync(documentsDir)) {
  fs.mkdirSync(documentsDir, { recursive: true });
}

const MAX_DOC_BYTES = 6 * 1024 * 1024;

const saveDocumentDataUrl = (dataUrl: string, prefix: string, clienteId: number): string => {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Formato de imagen no permitido. Usa JPG, PNG o WEBP.');
  }
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > MAX_DOC_BYTES) {
    throw new Error('La imagen excede el tamaño máximo permitido de 6 MB.');
  }
  const filename = `${prefix}-${clienteId}-${Date.now()}.${ext}`;
  const fullPath = path.join(documentsDir, filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/documents/${filename}`;
};

const resolveDocumentField = (
  rawValue: unknown,
  prefix: string,
  clienteId: number,
  currentValue: string | null
): string | null | undefined => {
  if (rawValue === undefined) return undefined;
  if (rawValue === null) return null;
  const trimmed = String(rawValue).trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('data:image/')) {
    return saveDocumentDataUrl(trimmed, prefix, clienteId);
  }
  if (trimmed.startsWith('/uploads/') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return currentValue;
};

// 1. Iniciar Sesión (ADMIN o CLIENTE)
router.post('/login', async (req, res): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Correo y contraseña requeridos' });
      return;
    }

    const user = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
      include: { cliente: true }
    });

    if (!user) {
      res.status(401).json({ success: false, message: 'Credenciales inválidas' });
      return;
    }

    if (user.status !== 'ACTIVO') {
      res.status(403).json({ success: false, message: 'La cuenta se encuentra inactiva. Contacta soporte.' });
      return;
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      res.status(401).json({ success: false, message: 'Credenciales inválidas' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    let clienteData = user.cliente;
    if (clienteData) {
      const puntosReales = await sincronizarPuntosCliente(prisma, clienteData.id);
      clienteData = { ...clienteData, puntosFidelidad: puntosReales };
    }

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        cliente: clienteData
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error en el servidor al autenticar', error: error.message });
  }
});

// 2. Registro de Clientes (SOLO ROL CLIENTE PERMITIDO)
router.post('/registro', async (req, res): Promise<void> => {
  try {
    const { nombre, apellidos, email, telefono, password } = req.body;

    if (!nombre || !apellidos || !email || !telefono || !password) {
      res.status(400).json({ success: false, message: 'Todos los campos obligatorios deben ser completados' });
      return;
    }

    const existingUser = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      res.status(409).json({ success: false, message: 'Ya existe una cuenta registrada con este correo electrónico' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // REGLA CRÍTICA: Un visitante NUNCA puede registrarse como ADMIN
    const newUser = await prisma.usuario.create({
      data: {
        email: email.toLowerCase(),
        password: hashedPassword,
        role: 'CLIENTE',
        status: 'ACTIVO',
        cliente: {
          create: {
            nombre,
            apellidos,
            telefono,
            puntosFidelidad: 0 // Se acumulan exclusivamente por rentas realizadas
          }
        }
      },
      include: { cliente: true }
    });

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Cuenta creada con éxito. ¡Bienvenido a KEYMOTORS!',
      token,
      user: {
        id: newUser.id,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        createdAt: newUser.createdAt,
        cliente: newUser.cliente
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al registrar cliente', error: error.message });
  }
});

// 3. Obtener Perfil del Usuario Autenticado
router.get('/perfil', authenticateToken, async (req: AuthRequest, res): Promise<void> => {
  try {
    const userId = req.user?.id;
    const user = await prisma.usuario.findUnique({
      where: { id: userId },
      include: { cliente: true }
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }

    let clientePerfil = user.cliente;
    if (clientePerfil) {
      const puntosReales = await sincronizarPuntosCliente(prisma, clientePerfil.id);
      clientePerfil = { ...clientePerfil, puntosFidelidad: puntosReales };
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        cliente: clientePerfil
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al obtener perfil', error: error.message });
  }
});

// 4. Actualizar Perfil del Usuario Autenticado (Cliente)
router.put('/perfil', authenticateToken, async (req: AuthRequest, res): Promise<void> => {
  try {
    const userId = req.user?.id;
    const {
      nombre,
      apellidos,
      telefono,
      direccion,
      ciudad,
      documentoIdentidad,
      licenciaConducir,
      fotoCredencial,
      fotoLicencia,
      newPassword
    } = req.body;

    const user = await prisma.usuario.findUnique({
      where: { id: userId },
      include: { cliente: true }
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }

    if (newPassword && String(newPassword).trim().length > 0) {
      if (String(newPassword).trim().length < 6) {
        res.status(400).json({ success: false, message: 'La nueva contraseña debe tener al menos 6 caracteres' });
        return;
      }
      const hashedPassword = await bcrypt.hash(String(newPassword).trim(), 10);
      await prisma.usuario.update({
        where: { id: userId },
        data: { password: hashedPassword }
      });
    }

    let updatedCliente = user.cliente;
    if (user.cliente) {
      let resolvedCredencial: string | null | undefined;
      let resolvedLicencia: string | null | undefined;
      try {
        resolvedCredencial = resolveDocumentField(
          fotoCredencial,
          'credencial',
          user.cliente.id,
          user.cliente.fotoCredencial
        );
        resolvedLicencia = resolveDocumentField(
          fotoLicencia,
          'licencia',
          user.cliente.id,
          user.cliente.fotoLicencia
        );
      } catch (fileErr: any) {
        res.status(400).json({
          success: false,
          message: fileErr?.message || 'Error al procesar la imagen del documento.',
        });
        return;
      }

      updatedCliente = await prisma.cliente.update({
        where: { id: user.cliente.id },
        data: {
          ...(nombre !== undefined && String(nombre).trim() ? { nombre: String(nombre).trim() } : {}),
          ...(apellidos !== undefined && String(apellidos).trim() ? { apellidos: String(apellidos).trim() } : {}),
          ...(telefono !== undefined && String(telefono).trim() ? { telefono: String(telefono).trim() } : {}),
          ...(direccion !== undefined ? { direccion: String(direccion).trim() || null } : {}),
          ...(ciudad !== undefined ? { ciudad: String(ciudad).trim() || null } : {}),
          ...(documentoIdentidad !== undefined ? { documentoIdentidad: String(documentoIdentidad).trim() || null } : {}),
          ...(licenciaConducir !== undefined ? { licenciaConducir: String(licenciaConducir).trim() || null } : {}),
          ...(resolvedCredencial !== undefined ? { fotoCredencial: resolvedCredencial } : {}),
          ...(resolvedLicencia !== undefined ? { fotoLicencia: resolvedLicencia } : {}),
        }
      });

      const puntosReales = await sincronizarPuntosCliente(prisma, user.cliente.id);
      updatedCliente = { ...updatedCliente, puntosFidelidad: puntosReales };
    }

    res.json({
      success: true,
      message: 'Perfil actualizado correctamente',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
        cliente: updatedCliente
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error al actualizar perfil', error: error.message });
  }
});

export default router;

