import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

/**
 * Inicializa datos mínimos de arranque (Admin, 4 vehículos oficiales y cupones)
 * únicamente cuando la base de datos está vacía. Nunca borra ni sobreescribe datos existentes.
 */
export async function ensureInitialData(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    // 1. Garantizar que exista al menos un usuario ADMIN
    const existingAdmin = await prisma.usuario.findFirst({ where: { role: 'ADMIN' } });
    if (!existingAdmin) {
      const adminEmail = (process.env.ADMIN_EMAIL || 'admin@keymotors.mx').trim().toLowerCase();
      const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
      const hashedPassword = await bcrypt.hash(adminPassword, 10);

      await prisma.usuario.create({
        data: {
          email: adminEmail,
          password: hashedPassword,
          role: 'ADMIN',
          status: 'ACTIVO',
        },
      });
      console.log(`✅ Usuario administrador inicial creado: ${adminEmail}`);
    }

    // 2. Garantizar las categorías y los 4 vehículos oficiales si la flotilla está vacía
    const vehicleCount = await prisma.vehiculo.count();
    if (vehicleCount === 0) {
      const catSedan = await prisma.categoriaVehiculo.upsert({
        where: { nombre: 'Sedán Compacto Económico' },
        update: {},
        create: {
          nombre: 'Sedán Compacto Económico',
          descripcion: 'Autos eficientes, cómodos y confiables con excelente rendimiento de combustible.',
          orden: 1,
        },
      });

      const catSedanMediano = await prisma.categoriaVehiculo.upsert({
        where: { nombre: 'Sedán Mediano & Espacioso' },
        update: {},
        create: {
          nombre: 'Sedán Mediano & Espacioso',
          descripcion: 'Gran espacio de cajuela y habitáculo ideal para familias y viajes.',
          orden: 2,
        },
      });

      await prisma.vehiculo.createMany({
        data: [
          {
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
            precio12Horas: 900,
            precioPorDia: 1200,
            precioHoraExtra: 100,
            depositoGarantia: 3000,
            estado: 'DISPONIBLE',
            permiteConChofer: false,
            permiteSinChofer: true,
            imagenPrincipal: '/cars/versa-2015-rojo.jpg',
            imagenesJson: JSON.stringify([
              '/cars/versa-2015-rojo.jpg',
              '/cars/versa-2015-rojo-trasera.jpg',
              '/cars/versa-2015-rojo-interior-estandar.jpg',
              '/cars/versa-2015-rojo-cajuela.jpg',
            ]),
            caracteristicasJson: JSON.stringify([
              'Color Rojo Metálico brillante',
              'Motor 1.6L 4 Cilindros de alto rendimiento (17 km/L)',
              'Excelente aire acondicionado enfriando al 100%',
              'Cajuela espaciosa de 460 litros',
            ]),
            equipamientoJson: JSON.stringify([
              'Transmisión Estándar (Manual de 5 velocidades)',
              'Conectividad Bluetooth & Manos Libres',
              'Frenos ABS con Asistencia Electrónica (EBD)',
              'Bolsas de aire frontales (Airbags)',
              'Vidrios y seguros eléctricos',
            ]),
            seguroVigencia: '2027-08-15',
            polizaSeguro: 'AXA-99218-KM',
          },
          {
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
            precio12Horas: 900,
            precioPorDia: 1200,
            precioHoraExtra: 100,
            depositoGarantia: 2800,
            estado: 'DISPONIBLE',
            permiteConChofer: false,
            permiteSinChofer: true,
            imagenPrincipal: '/cars/sentra-2009-rojo.jpg',
            imagenesJson: JSON.stringify([
              '/cars/sentra-2009-rojo.jpg',
              '/cars/sentra-2009-rojo-trasera.jpg',
              '/cars/sentra-2009-rojo-interior.jpg',
              '/cars/sentra-2009-rojo-cajuela.jpg',
            ]),
            caracteristicasJson: JSON.stringify([
              'Color Rojo Cereza elegante',
              'Motor 2.0L 16V 140 HP con marcha suave y silenciosa',
              'Habitáculo muy amplio con gran espacio para piernas traseras',
              'Suspensión suave para viajes en ciudad o carretera',
            ]),
            equipamientoJson: JSON.stringify([
              'Transmisión Automática Xtronic CVT',
              'Estéreo con entrada auxiliar y audio nítido',
              'Control de crucero al volante',
              'Rines de aluminio originales',
            ]),
            seguroVigencia: '2027-06-20',
            polizaSeguro: 'GNP-33821-KM',
          },
          {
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
            precio12Horas: 900,
            precioPorDia: 1200,
            precioHoraExtra: 100,
            depositoGarantia: 3200,
            estado: 'DISPONIBLE',
            permiteConChofer: false,
            permiteSinChofer: true,
            imagenPrincipal: '/cars/vdrive-gris.jpg',
            imagenesJson: JSON.stringify([
              '/cars/vdrive-gris.jpg',
              '/cars/vdrive-gris-trasera.jpg',
              '/cars/vdrive-gris-interior.jpg',
              '/cars/vdrive-gris-cabina-trasera.jpg',
            ]),
            caracteristicasJson: JSON.stringify([
              'Color Gris Oxford / Plata Metálico',
              'Modelo reciente con excelente eficiencia de combustible',
              'Motor 1.6L DOHC de 106 HP ágil y ligero',
              'Tanque de gasolina de 41L de máxima autonomía',
            ]),
            equipamientoJson: JSON.stringify([
              '6 Bolsas de aire (frontales, laterales y tipo cortina)',
              'Control Dinámico Vehicular (VDC) & Control de Tracción',
              'Asistente de Frenado (BA) y frenos ABS',
              'Aire acondicionado manual y computadora de viaje',
            ]),
            seguroVigencia: '2027-11-10',
            polizaSeguro: 'QUAL-88291-KM',
          },
          {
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
            precio12Horas: 900,
            precioPorDia: 1200,
            precioHoraExtra: 100,
            depositoGarantia: 3500,
            estado: 'DISPONIBLE',
            permiteConChofer: false,
            permiteSinChofer: true,
            imagenPrincipal: '/cars/versa-negro.jpg',
            imagenesJson: JSON.stringify([
              '/cars/versa-negro.jpg',
              '/cars/versa-negro-trasera.jpg',
              '/cars/versa-negro-interior.jpg',
              '/cars/versa-negro-cajuela.jpg',
            ]),
            caracteristicasJson: JSON.stringify([
              'Color Negro Profundo / Perlado Ejecutivo',
              'Diseño elegante con detalles cromados y faros de niebla',
              'Motor 1.6L de alto rendimiento con marcha suave y confiable',
              'Cámara de reversa y cajuela amplia de 460 litros',
            ]),
            equipamientoJson: JSON.stringify([
              'Pantalla táctil con conectividad Bluetooth & USB',
              'Encendido Push Start y llave inteligente iKey',
              'Bolsas de aire frontales y frenos ABS',
              'Aire acondicionado y rines de aluminio de 16"',
            ]),
            seguroVigencia: '2027-09-01',
            polizaSeguro: 'CHUBB-11209-KM',
          },
        ],
      });
      console.log('✅ Flotilla inicial de 4 vehículos KEYMOTORS registrada.');
    }

    // 3. Garantizar cupones básicos si no existen promociones
    const promoCount = await prisma.promocion.count();
    if (promoCount === 0) {
      await prisma.promocion.createMany({
        data: [
          {
            titulo: 'Especial Temporada de Viajes',
            codigoCupon: 'KEYPROMO10',
            descripcion: '10% de descuento en rentas de 3 días o más.',
            porcentajeDescuento: 0.1,
            fechaInicio: '2026-01-01',
            fechaFin: '2026-12-31',
            condiciones: 'Aplica en Versa, Sentra y V-Drive.',
            activo: true,
          },
          {
            titulo: 'Bono de Bienvenida Primer Viaje',
            codigoCupon: 'BIENVENIDO15',
            descripcion: '15% de descuento por bienvenida a clientes registrados.',
            porcentajeDescuento: 0.15,
            fechaInicio: '2026-01-01',
            fechaFin: '2026-12-31',
            condiciones: 'Válido para la primera reservación de nuevos clientes.',
            activo: true,
          },
        ],
      });
      console.log('✅ Promociones iniciales creadas (KEYPROMO10, BIENVENIDO15).');
    }
  } catch (err) {
    console.error('⚠️ Error durante la inicialización automática de BD:', err);
  } finally {
    await prisma.$disconnect();
  }
}
