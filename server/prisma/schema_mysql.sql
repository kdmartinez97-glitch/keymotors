-- ==========================================================
-- KEYMOTORS - ESQUEMA DE BASE DE DATOS RELACIONAL (MySQL 8.0)
-- Plataforma Inteligente de Renta de Vehículos con y sin Chofer
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `keymotors_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `keymotors_db`;

-- 1. Tabla Usuarios (Solo 2 roles permitidos: ADMIN y CLIENTE)
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('ADMIN', 'CLIENTE') NOT NULL DEFAULT 'CLIENTE',
  `status` ENUM('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'ACTIVO',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabla Clientes
CREATE TABLE IF NOT EXISTS `clientes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NOT NULL UNIQUE,
  `nombre` VARCHAR(100) NOT NULL,
  `apellidos` VARCHAR(100) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `direccion` VARCHAR(255) NULL,
  `ciudad` VARCHAR(100) NULL,
  `documento_identidad` VARCHAR(100) NULL,
  `licencia_conducir` VARCHAR(100) NULL,
  `puntos_fidelidad` INT NOT NULL DEFAULT 100,
  `nivel_membresia` ENUM('CLASSIC', 'GOLD', 'PLATINUM', 'BLACK') NOT NULL DEFAULT 'CLASSIC',
  `avatar_url` VARCHAR(255) NULL,
  `fecha_registro` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_cliente_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Tabla Categorías de Vehículos
CREATE TABLE IF NOT EXISTS `categorias_vehiculos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL UNIQUE,
  `descripcion` TEXT NOT NULL,
  `icono` VARCHAR(100) NULL,
  `orden` INT NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 4. Tabla Vehículos
CREATE TABLE IF NOT EXISTS `vehiculos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `marca` VARCHAR(100) NOT NULL,
  `modelo` VARCHAR(100) NOT NULL,
  `anio` INT NOT NULL,
  `placas` VARCHAR(50) NOT NULL UNIQUE,
  `vin` VARCHAR(100) NOT NULL UNIQUE,
  `categoria_id` INT NOT NULL,
  `kilometraje` INT NOT NULL DEFAULT 0,
  `transmision` ENUM('MANUAL', 'AUTOMATICA') NOT NULL DEFAULT 'AUTOMATICA',
  `combustible` ENUM('GASOLINA', 'DIESEL', 'HIBRIDO', 'ELECTRICO') NOT NULL DEFAULT 'GASOLINA',
  `capacidad_pasajeros` INT NOT NULL DEFAULT 5,
  `capacidad_maletas` INT NOT NULL DEFAULT 3,
  `precio_por_dia` DECIMAL(10,2) NOT NULL,
  `deposito_garantia` DECIMAL(10,2) NOT NULL DEFAULT 5000.00,
  `estado` ENUM('DISPONIBLE', 'RESERVADO', 'EN_USO', 'MANTENIMIENTO', 'FUERA_SERVICIO') NOT NULL DEFAULT 'DISPONIBLE',
  `permite_con_chofer` BOOLEAN NOT NULL DEFAULT TRUE,
  `permite_sin_chofer` BOOLEAN NOT NULL DEFAULT TRUE,
  `imagen_principal` TEXT NOT NULL,
  `imagenes_json` JSON NULL,
  `caracteristicas_json` JSON NULL,
  `equipamiento_json` JSON NULL,
  `seguro_vigencia` DATE NULL,
  `poliza_seguro` VARCHAR(100) NULL,
  `fecha_adquisicion` DATE NULL,
  `costo_adquisicion` DECIMAL(12,2) NULL,
  `observaciones` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_vehiculo_categoria` FOREIGN KEY (`categoria_id`) REFERENCES `categorias_vehiculos` (`id`)
) ENGINE=InnoDB;

-- 5. Tabla Choferes (Registros internos administrados sin acceso ni login)
CREATE TABLE IF NOT EXISTS `choferes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL,
  `apellidos` VARCHAR(100) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `numero_licencia` VARCHAR(100) NOT NULL UNIQUE,
  `tipo_licencia` VARCHAR(100) NOT NULL DEFAULT 'Tipo E (Transporte Ejecutivo)',
  `vigencia_licencia` DATE NOT NULL,
  `fecha_contratacion` DATE NOT NULL,
  `estado` ENUM('DISPONIBLE', 'ASIGNADO', 'DESCANSO', 'INACTIVO') NOT NULL DEFAULT 'DISPONIBLE',
  `tarifa_por_dia` DECIMAL(10,2) NOT NULL DEFAULT 650.00,
  `comision_porcentaje` DECIMAL(5,2) NOT NULL DEFAULT 15.00,
  `fotografia_url` TEXT NULL,
  `observaciones` TEXT NULL,
  `total_servicios` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Tabla Reservaciones
CREATE TABLE IF NOT EXISTS `reservaciones` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo_reservacion` VARCHAR(50) NOT NULL UNIQUE,
  `cliente_id` INT NOT NULL,
  `vehiculo_id` INT NOT NULL,
  `chofer_id` INT NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_fin` DATE NOT NULL,
  `lugar_recogida` VARCHAR(255) NOT NULL,
  `lugar_devolucion` VARCHAR(255) NOT NULL,
  `con_chofer` BOOLEAN NOT NULL DEFAULT FALSE,
  `num_dias` INT NOT NULL DEFAULT 1,
  `precio_dia` DECIMAL(10,2) NOT NULL,
  `costo_chofer` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `servicios_adicionales_json` JSON NULL,
  `subtotal` DECIMAL(10,2) NOT NULL,
  `descuento` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10,2) NOT NULL,
  `deposito_requerido` DECIMAL(10,2) NOT NULL,
  `estado` ENUM('PENDIENTE', 'EN_REVISION', 'CONFIRMADA', 'PREPARACION', 'EN_CURSO', 'FINALIZADA', 'CANCELADA') NOT NULL DEFAULT 'PENDIENTE',
  `notas_cliente` TEXT NULL,
  `motivo_cancelacion` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `fk_res_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`),
  CONSTRAINT `fk_res_vehiculo` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`),
  CONSTRAINT `fk_res_chofer` FOREIGN KEY (`chofer_id`) REFERENCES `choferes` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 7. Tabla Gastos (KEYMOTORS FINANCE)
CREATE TABLE IF NOT EXISTS `gastos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `vehiculo_id` INT NULL,
  `categoria` ENUM('GASOLINA', 'MANTENIMIENTO', 'REPARACION', 'SEGURO', 'SUELDO_CHOFER', 'COMISION', 'LAVADO', 'VERIFICACION', 'IMPUESTOS', 'OTRO') NOT NULL,
  `importe` DECIMAL(10,2) NOT NULL,
  `fecha` DATE NOT NULL,
  `descripcion` TEXT NOT NULL,
  `metodo_pago` VARCHAR(50) NOT NULL DEFAULT 'TRANSFERENCIA',
  `comprobante_url` TEXT NULL,
  `proveedor` VARCHAR(150) NULL,
  `registrado_por` VARCHAR(100) NOT NULL DEFAULT 'Admin',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_gasto_vehiculo` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 8. Tabla Mantenimientos (KEYMOTORS CARE)
CREATE TABLE IF NOT EXISTS `mantenimientos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `vehiculo_id` INT NOT NULL,
  `tipo` ENUM('PREVENTIVO', 'CORRECTIVO', 'CAMBIO_ACEITE', 'FRENOS', 'NEUMATICOS', 'REVISION_GENERAL') NOT NULL,
  `fecha` DATE NOT NULL,
  `kilometraje` INT NOT NULL,
  `costo` DECIMAL(10,2) NOT NULL,
  `taller` VARCHAR(150) NOT NULL,
  `descripcion` TEXT NOT NULL,
  `comprobante_url` TEXT NULL,
  `proximo_servicio_km` INT NULL,
  `proximo_servicio_fecha` DATE NULL,
  `estado` ENUM('PROGRAMADO', 'EN_PROCESO', 'REALIZADO') NOT NULL DEFAULT 'REALIZADO',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_mant_vehiculo` FOREIGN KEY (`vehiculo_id`) REFERENCES `vehiculos` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Tabla Promociones y Cupones
CREATE TABLE IF NOT EXISTS `promociones` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `titulo` VARCHAR(150) NOT NULL,
  `descripcion` TEXT NOT NULL,
  `codigo_cupon` VARCHAR(50) NOT NULL UNIQUE,
  `porcentaje_descuento` DECIMAL(4,2) NOT NULL DEFAULT 0.10,
  `monto_descuento` DECIMAL(10,2) NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_fin` DATE NOT NULL,
  `activo` BOOLEAN NOT NULL DEFAULT TRUE,
  `condiciones` TEXT NOT NULL,
  `imagen_url` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 10. Tabla Testimonios Verificados
CREATE TABLE IF NOT EXISTS `testimonios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `cliente_id` INT NOT NULL,
  `vehiculo_rentado` VARCHAR(150) NOT NULL,
  `calificacion` INT NOT NULL DEFAULT 5,
  `comentario` TEXT NOT NULL,
  `fecha_experiencia` VARCHAR(100) NOT NULL,
  `verificado` BOOLEAN NOT NULL DEFAULT TRUE,
  `publicado` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_testimonio_cliente` FOREIGN KEY (`cliente_id`) REFERENCES `clientes` (`id`)
) ENGINE=InnoDB;

-- 11. Tabla Mensajes de Contacto
CREATE TABLE IF NOT EXISTS `mensajes_contacto` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL,
  `telefono` VARCHAR(50) NOT NULL,
  `asunto` VARCHAR(150) NOT NULL,
  `mensaje` TEXT NOT NULL,
  `respondido` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 12. Tabla Notificaciones
CREATE TABLE IF NOT EXISTS `notificaciones` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NOT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `mensaje` TEXT NOT NULL,
  `tipo` ENUM('INFO', 'ALERTA', 'EXITO', 'ADVERTENCIA') NOT NULL DEFAULT 'INFO',
  `leido` BOOLEAN NOT NULL DEFAULT FALSE,
  `enlace` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_notif_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. Tabla Auditoría
CREATE TABLE IF NOT EXISTS `auditoria` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NULL,
  `accion` VARCHAR(100) NOT NULL,
  `modulo` VARCHAR(100) NOT NULL,
  `detalles` TEXT NOT NULL,
  `ip` VARCHAR(50) NULL,
  `fecha` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_audit_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

