import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando siembra de datos de flotilla real para KEYMOTORS...');

  // 1. Limpiar datos previos
  await prisma.pago.deleteMany({});
  await prisma.reservacion.deleteMany({});
  await prisma.gasto.deleteMany({});
  await prisma.mantenimiento.deleteMany({});
  await prisma.testimonio.deleteMany({});
  await prisma.mensajeContacto.deleteMany({});
  await prisma.promocion.deleteMany({});
  await prisma.vehiculo.deleteMany({});
  await prisma.categoriaVehiculo.deleteMany({});
  await prisma.chofer.deleteMany({});
  await prisma.cliente.deleteMany({});
  await prisma.usuario.deleteMany({});

  // 2. Crear Usuarios (Solo 2 roles permitidos: ADMIN y CLIENTE)
  const passwordAdmin = await bcrypt.hash('Admin123!', 10);
  const passwordCliente = await bcrypt.hash('Cliente123!', 10);

  const admin = await prisma.usuario.create({
    data: {
      email: 'admin@keymotors.mx',
      password: passwordAdmin,
      role: 'ADMIN',
      status: 'ACTIVO'
    }
  });

  const clienteUser = await prisma.usuario.create({
    data: {
      email: 'cliente@keymotors.mx',
      password: passwordCliente,
      role: 'CLIENTE',
      status: 'ACTIVO',
      cliente: {
        create: {
          nombre: 'Alejandro',
          apellidos: 'Morales Garza',
          telefono: '+52 55 8920 4400',
          direccion: 'Av. Insurgentes Sur 1602, Benito Juárez, CDMX',
          ciudad: 'Ciudad de México',
          documentoIdentidad: 'INE-892817291',
          licenciaConducir: 'CDMX-B-992819',
          puntosFidelidad: 850,
          nivelMembresia: 'GOLD'
        }
      }
    },
    include: { cliente: true }
  });

  console.log('✅ Usuarios creados: Admin y Cliente');

  // 3. Crear Categorías
  const catSedan = await prisma.categoriaVehiculo.create({
    data: { nombre: 'Sedán Compacto Económico', descripcion: 'Autos eficientes, cómodos y confiables con excelente rendimiento de combustible.', orden: 1 }
  });
  const catSedanMediano = await prisma.categoriaVehiculo.create({
    data: { nombre: 'Sedán Mediano & Espacioso', descripcion: 'Gran espacio de cajuela y habitáculo ideal para familias y viajes.', orden: 2 }
  });

  // 4. Crear Choferes (Registros internos sin acceso ni cuentas)
  const chofer1 = await prisma.chofer.create({
    data: {
      nombre: 'Roberto',
      apellidos: 'Sánchez Morales',
      telefono: '+52 55 4912 8821',
      email: 'roberto.sanchez@keymotors-driver.internal',
      numeroLicencia: 'CDMX-E-992182',
      tipoLicencia: 'Tipo E (Servicio de Transporte Ejecutivo)',
      vigenciaLicencia: '2028-09-15',
      fechaContratacion: '2023-04-10',
      estado: 'DISPONIBLE',
      tarifaPorDia: 650,
      comisionPorcentaje: 15,
      totalServicios: 142,
      observaciones: 'Conductor bilingüe, primeros auxilios y manejo defensivo.'
    }
  });

  const chofer2 = await prisma.chofer.create({
    data: {
      nombre: 'Carlos',
      apellidos: 'Ramírez Delgado',
      telefono: '+52 55 3301 9944',
      email: 'carlos.ramirez@keymotors-driver.internal',
      numeroLicencia: 'CDMX-E-774411',
      tipoLicencia: 'Tipo E',
      vigenciaLicencia: '2027-11-20',
      fechaContratacion: '2024-01-15',
      estado: 'DISPONIBLE',
      tarifaPorDia: 650,
      comisionPorcentaje: 15,
      totalServicios: 89,
      observaciones: 'Especialista en traslados foráneos y urbanos.'
    }
  });

  // 5. Crear los 4 Vehículos Exactos
  // 1) Versa 2015 Rojo
  const v1 = await prisma.vehiculo.create({
    data: {
      marca: 'Nissan',
      modelo: 'Versa Sense / Advance (Rojo)',
      anio: 2015,
      placas: 'KM-15-VR',
      vin: '3N1CN7AP7FL882101',
      categoriaId: catSedan.id,
      kilometraje: 96400,
      transmision: 'MANUAL',
      combustible: 'GASOLINA',
      capacidadPasajeros: 5,
      capacidadMaletas: 3,
      precioPorDia: 1200,
      depositoGarantia: 3000,
      estado: 'DISPONIBLE',
      permiteConChofer: true,
      permiteSinChofer: true,
      imagenPrincipal: '/cars/versa-2015-rojo.jpg',
      imagenesJson: JSON.stringify([
        '/cars/versa-2015-rojo.jpg',
        '/cars/versa-2015-rojo-trasera.jpg',
        '/cars/versa-2015-rojo-interior-estandar.jpg',
        '/cars/versa-2015-rojo-cajuela.jpg'
      ]),
      caracteristicasJson: JSON.stringify([
        'Color Rojo Metálico brillante',
        'Motor 1.6L 4 Cilindros de alto rendimiento (17 km/L)',
        'Excelente aire acondicionado enfriando al 100%',
        'Cajuela espaciosa de 460 litros'
      ]),
      equipamientoJson: JSON.stringify([
        'Transmisión Estándar (Manual de 5 velocidades)',
        'Conectividad Bluetooth & Manos Libres',
        'Frenos ABS con Asistencia Electrónica (EBD)',
        'Bolsas de aire frontales (Airbags)',
        'Vidrios y seguros eléctricos'
      ]),
      seguroVigencia: '2027-08-15',
      polizaSeguro: 'AXA-99218-KM'
    }
  });

  // 2) Sentra 2009 Rojo
  const v2 = await prisma.vehiculo.create({
    data: {
      marca: 'Nissan',
      modelo: 'Sentra Custom (Rojo)',
      anio: 2009,
      placas: 'KM-09-SR',
      vin: '3N1AB61E89L542190',
      categoriaId: catSedanMediano.id,
      kilometraje: 138000,
      transmision: 'AUTOMATICA',
      combustible: 'GASOLINA',
      capacidadPasajeros: 5,
      capacidadMaletas: 3,
      precioPorDia: 1200,
      depositoGarantia: 2800,
      estado: 'DISPONIBLE',
      permiteConChofer: true,
      permiteSinChofer: true,
      imagenPrincipal: '/cars/sentra-2009-rojo.jpg',
      imagenesJson: JSON.stringify([
        '/cars/sentra-2009-rojo.jpg',
        '/cars/sentra-2009-rojo-trasera.jpg',
        '/cars/sentra-2009-rojo-interior.jpg',
        '/cars/sentra-2009-rojo-cajuela.jpg'
      ]),
      caracteristicasJson: JSON.stringify([
        'Color Rojo Cereza elegante',
        'Motor 2.0L 16V 140 HP con marcha suave y silenciosa',
        'Habitáculo muy amplio con gran espacio para piernas traseras',
        'Suspensión suave para viajes en ciudad o carretera'
      ]),
      equipamientoJson: JSON.stringify([
        'Transmisión Automática Xtronic CVT',
        'Estéreo con entrada auxiliar y audio nítido',
        'Control de crucero al volante',
        'Rines de aluminio originales'
      ]),
      seguroVigencia: '2027-06-20',
      polizaSeguro: 'GNP-33821-KM'
    }
  });

  // 3) V-Drive Gris
  const v3 = await prisma.vehiculo.create({
    data: {
      marca: 'Nissan',
      modelo: 'V-Drive (Gris)',
      anio: 2025,
      placas: 'KM-25-VD',
      vin: '3N1CN8EP9PK119933',
      categoriaId: catSedan.id,
      kilometraje: 32500,
      transmision: 'MANUAL',
      combustible: 'GASOLINA',
      capacidadPasajeros: 5,
      capacidadMaletas: 3,
      precioPorDia: 1200,
      depositoGarantia: 3200,
      estado: 'DISPONIBLE',
      permiteConChofer: true,
      permiteSinChofer: true,
      imagenPrincipal: '/cars/vdrive-gris.jpg',
      imagenesJson: JSON.stringify([
        '/cars/vdrive-gris.jpg',
        '/cars/vdrive-gris-trasera.jpg',
        '/cars/vdrive-gris-interior.jpg',
        '/cars/vdrive-gris-cabina-trasera.jpg'
      ]),
      caracteristicasJson: JSON.stringify([
        'Color Gris Oxford / Plata Metálico',
        'Modelo reciente con excelente eficiencia de combustible',
        'Motor 1.6L DOHC de 106 HP ágil y ligero',
        'Tanque de gasolina de 41L de máxima autonomía'
      ]),
      equipamientoJson: JSON.stringify([
        '6 Bolsas de aire (frontales, laterales y tipo cortina)',
        'Control Dinámico Vehicular (VDC) & Control de Tracción',
        'Asistente de Frenado (BA) y frenos ABS',
        'Aire acondicionado manual y computadora de viaje'
      ]),
      seguroVigencia: '2027-11-10',
      polizaSeguro: 'QUAL-88291-KM'
    }
  });

  // 4) Versa Negro
  const v4 = await prisma.vehiculo.create({
    data: {
      marca: 'Nissan',
      modelo: 'Versa Exclusive (Negro)',
      anio: 2019,
      placas: 'KM-19-VN',
      vin: '3N1CN8FP4NK665522',
      categoriaId: catSedan.id,
      kilometraje: 44100,
      transmision: 'AUTOMATICA',
      combustible: 'GASOLINA',
      capacidadPasajeros: 5,
      capacidadMaletas: 3,
      precioPorDia: 1200,
      depositoGarantia: 3500,
      estado: 'DISPONIBLE',
      permiteConChofer: true,
      permiteSinChofer: true,
      imagenPrincipal: '/cars/versa-negro.jpg',
      imagenesJson: JSON.stringify([
        '/cars/versa-negro.jpg',
        '/cars/versa-negro-trasera.jpg',
        '/cars/versa-negro-interior.jpg',
        '/cars/versa-negro-cajuela.jpg'
      ]),
      caracteristicasJson: JSON.stringify([
        'Color Negro Profundo / Perlado Ejecutivo',
        'Diseño elegante con detalles cromados y faros de niebla',
        'Motor 1.6L de alto rendimiento con marcha suave y confiable',
        'Cámara de reversa y cajuela amplia de 460 litros'
      ]),
      equipamientoJson: JSON.stringify([
        'Pantalla táctil con conectividad Bluetooth & USB',
        'Encendido Push Start y llave inteligente iKey',
        'Bolsas de aire frontales y frenos ABS',
        'Aire acondicionado y rines de aluminio de 16"'
      ]),
      seguroVigencia: '2027-09-01',
      polizaSeguro: 'CHUBB-11209-KM'
    }
  });

  // 6. Promociones
  await prisma.promocion.createMany({
    data: [
      {
        titulo: 'Especial Temporada de Viajes',
        codigoCupon: 'KEYPROMO10',
        descripcion: '10% de descuento en rentas de 3 días o más.',
        porcentajeDescuento: 0.10,
        fechaInicio: '2026-01-01',
        fechaFin: '2026-12-31',
        condiciones: 'Aplica en Versa, Sentra y V-Drive.',
        activo: true
      },
      {
        titulo: 'Bono de Bienvenida Primer Viaje',
        codigoCupon: 'BIENVENIDO15',
        descripcion: '15% de descuento por bienvenida a clientes registrados.',
        porcentajeDescuento: 0.15,
        fechaInicio: '2026-01-01',
        fechaFin: '2026-12-31',
        condiciones: 'Válido para la primera reservación de nuevos clientes.',
        activo: true
      },
      {
        titulo: 'Servicio con Chofer Ejecutivo',
        codigoCupon: 'VIPKEY',
        descripcion: '20% de descuento contratando chofer en Versa Negro o V-Drive.',
        porcentajeDescuento: 0.20,
        fechaInicio: '2026-01-01',
        fechaFin: '2026-12-31',
        condiciones: 'Aplica en servicio con chofer.',
        activo: true
      }
    ]
  });

  // 7. Testimonios
  if (clienteUser.cliente) {
    await prisma.testimonio.create({
      data: {
        clienteId: clienteUser.cliente.id,
        vehiculoRentado: 'Nissan Versa Sense / Advance (Rojo)',
        calificacion: 5,
        comentario: 'Renté el Versa 2015 rojo para una semana de trabajo. Súper ahorrador de gasolina, aire acondicionado al 100 y muy cómodo. El proceso fue transparente y sin sorpresas.',
        fechaExperiencia: '14 de Octubre de 2026',
        verificado: true,
        publicado: true
      }
    });
  }

  // 8. Gastos de ejemplo
  await prisma.gasto.create({
    data: {
      vehiculoId: v1.id,
      categoria: 'MANTENIMIENTO',
      importe: 1850,
      fecha: '2026-11-02',
      descripcion: 'Servicio de afinación mayor y cambio de aceite sintético Nissan Versa Rojo.',
      metodoPago: 'TRANSFERENCIA',
      registradoPor: 'Admin'
    }
  });

  console.log('🎉 Flotilla de 4 vehículos Nissan sembrada exitosamente en la base de datos.');
}

main()
  .catch((e) => {
    console.error('❌ Error en el seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
