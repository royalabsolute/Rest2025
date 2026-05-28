-- ─────────────────────────────────────────────────────────────
-- Base de datos: `restaurante_escolar_db`
-- Consolidado Unificado con Estado de Verdad Global
-- Nombre exacto configurado en backend/.env → DB_NAME=restaurante_escolar_db
-- ─────────────────────────────────────────────────────────────

CREATE DATABASE IF NOT EXISTS `restaurante_escolar_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `restaurante_escolar_db`;

SET FOREIGN_KEY_CHECKS = 0;

-- ─────────────────────────────────────────────────────────────
-- Limpieza de Tablas Existentes
-- ─────────────────────────────────────────────────────────────
DROP TABLE IF EXISTS `system_config`;
DROP TABLE IF EXISTS `configuracion_institucional`;
DROP TABLE IF EXISTS `configuraciones`;
DROP TABLE IF EXISTS `system_activities`;
DROP TABLE IF EXISTS `auditoria`;
DROP TABLE IF EXISTS `mensajes`;
DROP TABLE IF EXISTS `sesiones_trabajo`;
DROP TABLE IF EXISTS `justificaciones`;
DROP TABLE IF EXISTS `asistencias_suplentes`;
DROP TABLE IF EXISTS `suplentes`;
DROP TABLE IF EXISTS `asistencias`;
DROP TABLE IF EXISTS `acudientes`;
DROP TABLE IF EXISTS `estudiantes`;
DROP TABLE IF EXISTS `usuarios`;

SET FOREIGN_KEY_CHECKS = 1;

-- ─────────────────────────────────────────────────────────────
-- 1. Tabla de Usuarios (Identidad Central y Matrícula)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `matricula` varchar(50) DEFAULT NULL COMMENT 'Identificador/Código único (ADMINXXX, SECXXX, ESTXXX, etc.)',
  `password` varchar(255) NOT NULL,
  `rol` enum('estudiante','alfabetizador','docente','secretaria','coordinador_convivencia','admin') NOT NULL,
  `estado` enum('pendiente','validado','rechazado','suspendido') DEFAULT 'pendiente',
  `motivo_rechazo` text DEFAULT NULL,
  `motivo_suspension` text DEFAULT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `ultimo_login` timestamp NULL DEFAULT NULL,
  `token_recuperacion` varchar(255) DEFAULT NULL,
  `token_expiracion` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `matricula` (`matricula`),
  KEY `idx_usuarios_estado` (`estado`),
  KEY `idx_usuarios_rol` (`rol`),
  KEY `idx_usuarios_rol_estado` (`rol`,`estado`),
  KEY `idx_usuarios_email` (`email`),
  KEY `idx_usuarios_fecha_registro` (`fecha_registro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 2. Tabla de Estudiantes (Datos Académicos)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `estudiantes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `fecha_nacimiento` date NOT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `grado` varchar(20) NOT NULL,
  `jornada` enum('Mañana','Tarde') NOT NULL DEFAULT 'Mañana',
  `estrato` int(11) NOT NULL CHECK (`estrato` between 1 and 6),
  `codigo_qr` varchar(255) DEFAULT NULL,
  `foto_perfil` varchar(255) DEFAULT NULL,
  `faltas_consecutivas` int(11) DEFAULT 0,
  `grupo_etnico` enum('ninguno','indigena','afrodescendiente','rom','raizal','palenquero') DEFAULT 'ninguno',
  `es_desplazado` tinyint(1) DEFAULT 0,
  `fecha_ingreso` date DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `prioridad` int(11) DEFAULT 5 COMMENT 'Prioridad: 1=Máxima, 5=Mínima',
  `qr_usado` tinyint(1) DEFAULT 0 COMMENT 'Para escenarios de pruebas de QR',
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario_id` (`usuario_id`),
  UNIQUE KEY `codigo_barras` (`codigo_qr`),
  KEY `idx_estudiantes_prioridad` (`jornada`,`grado`,`grupo_etnico`,`es_desplazado`,`estrato`),
  KEY `idx_estudiantes_usuario_id` (`usuario_id`),
  KEY `idx_estudiantes_grado_jornada` (`grado`,`jornada`),
  KEY `idx_estudiantes_estrato` (`estrato`),
  KEY `idx_estudiantes_nombre_apellidos` (`nombre`,`apellidos`),
  CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 3. Tabla de Acudientes (Relación Hermandad Permitida)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `acudientes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estudiante_id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `cedula` varchar(20) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `email` varchar(255) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_acudientes_estudiante_id` (`estudiante_id`),
  UNIQUE KEY `cedula` (`cedula`),
  CONSTRAINT `acudientes_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 4. Tabla de Asistencias (Registro de Entradas)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `asistencias` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estudiante_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_entrada` time NOT NULL,
  `metodo_registro` enum('escaner','camara','manual') NOT NULL,
  `registrado_por` int(11) NOT NULL,
  `validado` tinyint(1) DEFAULT 1,
  `observaciones` text DEFAULT NULL,
  `rechazado` tinyint(1) DEFAULT 0 COMMENT '1 si fue rechazada, 0 si fue aceptada',
  `motivo_rechazo` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_asistencia` (`estudiante_id`,`fecha`),
  KEY `registrado_por` (`registrado_por`),
  KEY `idx_asistencias_fecha` (`fecha`),
  KEY `idx_asistencias_estudiante` (`estudiante_id`),
  KEY `idx_rechazado` (`rechazado`,`estudiante_id`,`fecha`),
  CONSTRAINT `asistencias_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `asistencias_ibfk_2` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 5. Tabla de Suplentes
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `suplentes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombres` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `grado` varchar(20) NOT NULL,
  `jornada` enum('Mañana','Tarde') NOT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `registrado_por` int(11) NOT NULL,
  `total_asistencias` int(11) DEFAULT 0,
  `activo` tinyint(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  KEY `registrado_por` (`registrado_por`),
  KEY `idx_suplentes_grado` (`grado`),
  CONSTRAINT `suplentes_ibfk_1` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 6. Tabla de Asistencias de Suplentes
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `asistencias_suplentes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `suplente_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_entrada` time NOT NULL,
  `registrado_por` int(11) NOT NULL,
  `observaciones` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_asistencia_suplente` (`suplente_id`,`fecha`),
  KEY `registrado_por` (`registrado_por`),
  KEY `idx_asistencias_suplentes_fecha` (`fecha`),
  CONSTRAINT `asistencias_suplentes_ibfk_1` FOREIGN KEY (`suplente_id`) REFERENCES `suplentes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `asistencias_suplentes_ibfk_2` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 7. Tabla de Justificaciones
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `justificaciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `estudiante_id` int(11) NOT NULL,
  `fecha_falta` date NOT NULL,
  `motivo` text NOT NULL,
  `archivo_adjunto` varchar(255) DEFAULT NULL,
  `estado` enum('pendiente','aprobada','rechazada') DEFAULT 'pendiente',
  `fecha_solicitud` timestamp NOT NULL DEFAULT current_timestamp(),
  `revisado_por` int(11) DEFAULT NULL,
  `fecha_revision` timestamp NULL DEFAULT NULL,
  `comentario_secretaria` text DEFAULT NULL,
  `notas_coordinador` text DEFAULT NULL,
  `editado_por` int(11) DEFAULT NULL,
  `fecha_edicion` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `estudiante_id` (`estudiante_id`),
  KEY `revisado_por` (`revisado_por`),
  KEY `idx_justificaciones_estado` (`estado`),
  KEY `fk_justificaciones_editado_por` (`editado_por`),
  CONSTRAINT `fk_justificaciones_editado_por` FOREIGN KEY (`editado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `justificaciones_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `justificaciones_ibfk_2` FOREIGN KEY (`revisado_por`) REFERENCES `usuarios` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 8. Tabla de Sesiones de Trabajo (Sin ON UPDATE en hora_inicio)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `sesiones_trabajo` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_inicio` timestamp NOT NULL DEFAULT current_timestamp() COMMENT 'Hora fija de inicio sin alteración automática',
  `hora_fin` timestamp NULL DEFAULT NULL,
  `total_horas` decimal(4,2) DEFAULT NULL,
  `estudiantes_atendidos` int(11) DEFAULT 0,
  `tipo_sesion` enum('alfabetizacion','docencia','administrativa') DEFAULT 'alfabetizacion',
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `idx_sesiones_usuario_fecha` (`usuario_id`,`fecha`),
  CONSTRAINT `sesiones_trabajo_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 9. Tabla de Mensajería Interna
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `mensajes` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `emisor_id` int(11) NOT NULL,
  `receptor_id` int(11) NOT NULL,
  `asunto` varchar(255) NOT NULL,
  `mensaje` text NOT NULL,
  `fecha_envio` timestamp NOT NULL DEFAULT current_timestamp(),
  `leido` tinyint(1) DEFAULT 0,
  `tipo` enum('individual','masivo') DEFAULT 'individual',
  PRIMARY KEY (`id`),
  KEY `emisor_id` (`emisor_id`),
  KEY `idx_mensajes_receptor` (`receptor_id`),
  CONSTRAINT `mensajes_ibfk_1` FOREIGN KEY (`emisor_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `mensajes_ibfk_2` FOREIGN KEY (`receptor_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 10. Tabla de Auditoría
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `auditoria` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `usuario_id` int(11) DEFAULT NULL,
  `tabla_afectada` varchar(50) NOT NULL,
  `accion` enum('CREATE','UPDATE','DELETE') NOT NULL,
  `registro_id` int(11) DEFAULT NULL,
  `datos_anteriores` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`datos_anteriores`)),
  `datos_nuevos` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`datos_nuevos`)),
  `fecha_accion` timestamp NOT NULL DEFAULT current_timestamp(),
  `ip_address` varchar(45) DEFAULT NULL,
  `descripcion` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `usuario_id` (`usuario_id`),
  KEY `idx_auditoria_fecha` (`fecha_accion`),
  CONSTRAINT `auditoria_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 11. Tabla de Actividades de Sistema
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `system_activities` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `activity_type` varchar(50) NOT NULL,
  `description` text NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `user_role` varchar(20) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_activity_type` (`activity_type`),
  KEY `idx_created_at` (`created_at`),
  KEY `idx_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 12. Configuración General del Sistema
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `configuraciones` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `clave` varchar(100) NOT NULL,
  `valor` text NOT NULL,
  `descripcion` text DEFAULT NULL,
  `fecha_modificacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `clave` (`clave`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ─────────────────────────────────────────────────────────────
-- 13. Configuración Institucional (Fuente Única de Cupos)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `configuracion_institucional` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nombre_institucion` varchar(255) NOT NULL DEFAULT 'I.E. San Antonio de Prado',
  `direccion` varchar(255) NOT NULL DEFAULT 'Cra. 77, 41 sur #02',
  `telefono` varchar(20) NOT NULL DEFAULT '3004154444',
  `nit` varchar(20) NOT NULL DEFAULT '901240123-4',
  `rector` varchar(255) DEFAULT 'Rector General',
  `coordinador` varchar(255) DEFAULT 'Coordinador Académico',
  `email` varchar(255) DEFAULT 'contacto@iestudent.edu.co',
  `limite_cupos_restaurante` int(11) NOT NULL DEFAULT 270 COMMENT 'Única fuente de verdad de cupos',
  `logo_url` varchar(255) DEFAULT '/assets/images/logo-institucion.png',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─────────────────────────────────────────────────────────────
-- 14. Estado del Servidor
-- ─────────────────────────────────────────────────────────────
CREATE TABLE `system_config` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `config_key` varchar(100) NOT NULL,
  `config_value` text NOT NULL,
  `description` text DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `config_key` (`config_key`),
  UNIQUE KEY `idx_config_key` (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


-- ─────────────────────────────────────────────────────────────
-- SEMILLAS DE DATOS E INICIALIZACIÓN
-- ─────────────────────────────────────────────────────────────

-- Inserción de Configuraciones Generales
INSERT INTO `configuraciones` (`id`, `clave`, `valor`, `descripcion`) VALUES
(1, 'password_min_length', '8', 'Longitud mínima de contraseña'),
(2, 'password_require_alphanumeric', 'true', 'Requiere caracteres alfanuméricos'),
(3, 'password_require_special', 'true', 'Requiere carácter especial @'),
(4, 'max_faltas_consecutivas', '4', 'Máximo de faltas consecutivas antes de suspensión'),
(5, 'email_recovery_enabled', 'true', 'Habilitar recuperación por email'),
(6, 'token_expiration_hours', '24', 'Horas de expiración del token');

-- Inserción de Configuración Institucional
INSERT INTO `configuracion_institucional` (`id`, `nombre_institucion`, `direccion`, `telefono`, `nit`, `rector`, `coordinador`, `email`, `limite_cupos_restaurante`, `logo_url`) VALUES
(1, 'I.E. San Antonio de Prado', 'Cra. 77, 41 sur #02', '3004154444', '901240123-4', 'Rector General', 'Coordinador Académico', 'contacto@iestudent.edu.co', 270, '/assets/images/logo-institucion.png');

-- Inserción del Estado del Servidor
INSERT INTO `system_config` (`id`, `config_key`, `config_value`, `description`) VALUES
(5, 'last_backup', '2026-05-27T19:00:00.000Z', 'Fecha y hora del último respaldo'),
(6, 'system_version', '2.0.0', 'Versión actual del sistema'),
(7, 'database_status', 'active', 'Estado de la base de datos'),
(8, 'server_status', 'online', 'Estado del servidor');

-- Inserción de Usuarios de Prueba (Contraseña: "Mega1321@")
INSERT INTO `usuarios` (`id`, `email`, `matricula`, `password`, `rol`, `estado`) VALUES
(1, 'administrador@gmail.com', 'ADMIN001', '$2b$12$TvPCbmvyF6RleBtmfKHeDu40Lr/tILFYQiHXUIIMDZfDutrjy8x7u', 'admin', 'validado'),
(2, 'operador@gmail.com', 'ALF001', '$2b$12$TvPCbmvyF6RleBtmfKHeDu40Lr/tILFYQiHXUIIMDZfDutrjy8x7u', 'alfabetizador', 'validado'),
(3, 'estudiante@gmail.com', 'EST001', '$2b$12$TvPCbmvyF6RleBtmfKHeDu40Lr/tILFYQiHXUIIMDZfDutrjy8x7u', 'estudiante', 'validado'),
(4, 'suplente@gmail.com', 'EST002', '$2b$12$TvPCbmvyF6RleBtmfKHeDu40Lr/tILFYQiHXUIIMDZfDutrjy8x7u', 'estudiante', 'validado');

-- Inserción de Datos del Estudiante Regular
INSERT INTO `estudiantes` (`id`, `usuario_id`, `nombre`, `apellidos`, `fecha_nacimiento`, `telefono`, `grado`, `jornada`, `estrato`, `codigo_qr`) VALUES
(1, 3, 'Mateo', 'Gomez Arango', '2009-03-12', '3156829910', '10°1', 'Mañana', 2, 'QR_EST_3_1761841537535_A');

-- Inserción del Estudiante Suplente en su Tabla Hija
INSERT INTO `suplentes` (`id`, `nombres`, `apellidos`, `grado`, `jornada`, `registrado_por`, `activo`) VALUES
(1, 'Suplente', 'Prueba Uno', '11°2', 'Tarde', 1, 1);
