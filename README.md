# KEYMOTORS — Plataforma Inteligente de Renta de Vehículos con y sin Chofer

> **"No solo rentamos autos, creamos experiencias de movilidad."**

---

## 🏎️ 1. Descripción del Proyecto

**KEYMOTORS** es un ecosistema tecnológico integral de movilidad ejecutiva y turística de alta gama diseñado para superar la experiencia de las arrendadoras tradicionales. Combina una página comercial visualmente impactante, un cotizador transparente en tiempo real, un portal privado para clientes con programa de lealtad, y un panel administrativo empresarial con control financiero riguroso, mantenimiento preventivo e inteligencia de negocios.

---

## 👥 2. Modelo de Roles Estricto (2 Roles Únicos)

El sistema opera bajo una estricta política de dos roles:

1. **ADMIN (Administrador Maestro):**
   - Control total de la flotilla vehicular y expedientes digitales.
   - Administración de registros de choferes internos.
   - Supervisión de reservaciones y rentas activas.
   - Control financiero: Ingresos, Gastos, Ganancia Neta y Flujo de caja.
   - Mantenimiento preventivo (*KEYMOTORS CARE*).
   - Inteligencia empresarial (*KEYMOTORS SMART*).
   - Generación de reportes ejecutivos en PDF y Excel.

2. **CLIENTE (Usuario Registrado):**
   - Registro e inicio de sesión seguro con JWT y Bcrypt.
   - Consulta de reservaciones pasadas y vigentes.
   - Descarga de comprobantes oficiales de reservación en PDF.
   - Gestión de vehículos favoritos.
   - Acceso al programa de recompensas **KEYMOTORS CLUB** (Classic, Gold, Platinum, Black).

> **IMPORTANTE:** Los choferes son **exclusivamente registros internos administrados**. No cuentan con credenciales, ni cuentas, ni acceso al sistema. Tampoco existe el rol de supervisor.

---

## 🛠️ 3. Tecnologías Utilizadas

### Frontend:
- **React.js 18** + **Vite 5** (TypeScript)
- **Tailwind CSS 3** con paleta de lujo (Azul marino profundo `#050B14`, Azul eléctrico `#0066FF`, destellos neon y glassmorphism)
- **Lucide React** (Iconografía moderna y estilizada)
- **Recharts** (Gráficas interactivas de ingresos, gastos y ocupación)
- **React Router 6** (Rutas públicas y privadas protegidas por rol)
- **Zustand** (Gestión centralizada de estado para autenticación, flotilla y flujo de reservación)
- **SweetAlert2** (Alertas y modales de confirmación interactivos)
- **jsPDF & jsPDF-AutoTable** (Generación de comprobantes y reportes ejecutivos)
- **ExcelJS** (Exportación de sábanas financieras a formato `.xlsx`)

### Backend:
- **Node.js** + **Express** (API REST modular en TypeScript)
- **Prisma ORM** (Modelado relacional con soporte para SQLite y MySQL 8.0)
- **JWT (JSON Web Tokens)** + **Bcrypt** (Cifrado de contraseñas y control de sesiones)

---

## 🌟 4. Módulos y Funcionalidades Desarrolladas

### 🌐 Página Pública Comercial
- **Hero & Buscador Inteligente:** Selección de fechas, horas, sucursales (Aeropuerto T1/T2, Polanco, Santa Fe, Domicilio), tipo de vehículo y selector de modalidad (Con Chofer VIP / Sin Chofer).
- **¿Por qué elegir KEYMOTORS?:** 6 ventajas reales comprobadas (transparencia de precios, choferes certificados, atención 24/7).
- **Flotilla Exclusiva:** Tarjetas dinámicas con fotos en alta resolución, especificaciones mecánicas, filtros por categoría, transmisión, precio y botón para comparar.
- **9 Servicios de Movilidad:**
  1. Renta por Día
  2. Renta Semanal con descuento
  3. Renta Mensual / Renting corporativo
  4. Renta con Chofer VIP
  5. Renta sin Chofer
  6. Transporte para Eventos y Bodas
  7. Servicios Empresariales
  8. Traslados Especiales & Aeropuerto
  9. Entrega a Domicilio y Hoteles
- **Cotizador Inteligente en 5 Pasos:**
  1. Seleccionar Vehículo
  2. Fechas, Horas y Puntos de Entrega
  3. Coberturas y Servicios VIP Adicionales
  4. Desglose Financiero Transparente con Aplicación de Cupones
  5. Confirmación con Código Único Oficial de Reservación (`KM-2026-XXXX`)
- **Comparador Lado a Lado:** Comparación simultánea de hasta 3 vehículos (potencia, pasajeros, maletas, transmisión, garantía y tarifa).
- **KEYMOTORS TRAVEL:** Planificador inteligente de rutas y viajes según pasajeros, días y estilo de experiencia.
- **Asistente Virtual "KEY":** Chatbot inteligente con base de conocimiento empresarial real y derivación directa a asesores humanos vía WhatsApp.
- **Testimonios Verificados:** Reseñas publicadas exclusivamente de clientes con rentas concluidas.
- **Nuestra Empresa:** Historia, Misión, Visión, Valores y Compromiso de Calidad.
- **Preguntas Frecuentes (FAQ):** Acordeón interactivo con buscador de dudas comunes.
- **Contacto & WhatsApp Flotante:** Formulario interactivo, datos corporativos, mapa visual y botón flotante de WhatsApp.

### 👤 Portal del Cliente
- Bienvenida personalizada con nivel de membresía.
- Tarjeta de Próxima Reservación con folio y fecha.
- Historial de reservaciones con botón de descarga de comprobante en PDF y opción de cancelación sin costo (con más de 48 hrs).
- Vehículos favoritos guardados.
- **KEYMOTORS CLUB:** Puntos acumulados, niveles de lealtad y beneficios de descuento.
- Perfil del cliente con edición de datos personales, teléfono, dirección y cambio de contraseña.

### 🏢 Panel Administrativo Empresarial
- **Dashboard:** 11 indicadores clave en tiempo real, gráficas de ingresos vs gastos (Recharts AreaChart) y ocupación de flotilla (PieChart).
- **Gestión de Vehículos:** Expediente digital, kilometraje, VIN, placas, seguros y rentabilidad acumulada.
- **Gestión de Choferes:** Registros internos sin acceso al sistema, tarifas, comisiones y cambio de estado (Disponible, Asignado, Descanso).
- **Reservaciones:** Control de solicitudes, inicio de rentas activas y finalizaciones.
- **KEYMOTORS FINANCE:** Control estricto `GANANCIA NETA = INGRESOS - GASTOS`, registro de gastos operativos y márgenes de utilidad.
- **KEYMOTORS CARE:** Bitácora de mantenimiento, reparaciones y alertas de kilometraje próximo.
- **KEYMOTORS SMART:** Inteligencia de negocios que emite recomendaciones operativas sustentadas con datos reales de la plataforma.
- **Check-In y Check-Out Digital:** Acta de entrega y devolución con kilometraje, combustible, fotos y conformidad.
- **Exportación de Reportes:** Generación con un solo clic de informes ejecutivos en PDF (jsPDF) y libros en Excel (ExcelJS).

---

## 🚀 5. Instrucciones de Instalación y Ejecución

### Prerrequisitos:
- Node.js versión 18 o superior.
- npm.
- (Opcional) MySQL 8.0 / XAMPP si deseas ejecutar con base de datos MySQL local en el puerto 3306.

### Paso 1: Configuración del Backend
```bash
cd server
npm install
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```
*El servidor iniciará en `http://localhost:5000` con la base de datos sincronizada y datos de prueba precargados.*

### Paso 2: Configuración del Frontend
```bash
cd client
npm install
npm run dev
```
*El cliente iniciará en `http://localhost:5173` listo para navegar.*

---

## 🔑 6. Credenciales de Prueba

| Rol | Correo Electrónico | Contraseña | Destino en la Plataforma |
| :--- | :--- | :--- | :--- |
| **ADMINISTRADOR** | `admin@keymotors.mx` | `Admin123!` | `/admin` (Panel Empresarial) |
| **CLIENTE** | `cliente@keymotors.mx` | `Cliente123!` | `/portal` (Portal del Cliente) |

---

## 🗄️ 7. Esquema de Base de Datos para MySQL 8.0
Si requieres montar la base de datos directamente en tu gestor MySQL (Workbench o phpMyAdmin), se incluye el script SQL completo en:
`server/prisma/schema_mysql.sql`

Solo debes ejecutarlo en MySQL y actualizar tu `server/.env`:
```env
DATABASE_URL="mysql://usuario:password@localhost:3306/keymotors_db"
```
Luego ejecuta: `npx prisma db push` dentro de la carpeta `server`.

