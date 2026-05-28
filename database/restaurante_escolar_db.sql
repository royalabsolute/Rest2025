-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 30-10-2025 a las 18:03:28
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `restaurante_escolar_db`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `acudientes`
--

CREATE TABLE `acudientes` (
  `id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `cedula` varchar(20) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `email` varchar(255) NOT NULL,
  `matricula` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `acudientes`
--

INSERT INTO `acudientes` (`id`, `estudiante_id`, `nombre`, `apellidos`, `cedula`, `telefono`, `email`, `matricula`) VALUES
(1, 2, 'Nora Hela ', 'Quintero Arango', '43603168', '3163903080', 'jadeaa1220@gmail.com', NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `asistencias`
--

CREATE TABLE `asistencias` (
  `id` int(11) NOT NULL,
  `estudiante_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_entrada` time NOT NULL,
  `metodo_registro` enum('escaner','camara','manual') NOT NULL,
  `registrado_por` int(11) NOT NULL,
  `validado` tinyint(1) DEFAULT 1,
  `observaciones` text DEFAULT NULL,
  `rechazado` tinyint(1) DEFAULT 0 COMMENT '1 si la entrada fue rechazada, 0 si fue aceptada',
  `motivo_rechazo` text DEFAULT NULL COMMENT 'Motivo por el cual se rechazó la entrada'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `asistencias_suplentes`
--

CREATE TABLE `asistencias_suplentes` (
  `id` int(11) NOT NULL,
  `suplente_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_entrada` time NOT NULL,
  `registrado_por` int(11) NOT NULL,
  `observaciones` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `asistencias_suplentes`
--

INSERT INTO `asistencias_suplentes` (`id`, `suplente_id`, `fecha`, `hora_entrada`, `registrado_por`, `observaciones`) VALUES
(1, 9, '2025-08-17', '17:39:07', 8, NULL),
(10, 9, '2025-09-05', '14:00:00', 8, NULL);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `auditoria`
--

CREATE TABLE `auditoria` (
  `id` int(11) NOT NULL,
  `usuario_id` int(11) DEFAULT NULL,
  `tabla_afectada` varchar(50) NOT NULL,
  `accion` enum('CREATE','UPDATE','DELETE') NOT NULL,
  `registro_id` int(11) DEFAULT NULL,
  `datos_anteriores` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`datos_anteriores`)),
  `datos_nuevos` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`datos_nuevos`)),
  `fecha_accion` timestamp NOT NULL DEFAULT current_timestamp(),
  `ip_address` varchar(45) DEFAULT NULL,
  `descripcion` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `auditoria`
--

INSERT INTO `auditoria` (`id`, `usuario_id`, `tabla_afectada`, `accion`, `registro_id`, `datos_anteriores`, `datos_nuevos`, `fecha_accion`, `ip_address`, `descripcion`) VALUES
(1, 8, 'usuarios', 'DELETE', 22, NULL, NULL, '2025-08-12 22:55:59', NULL, 'Eliminación de usuario: testuser3@example.com (estudiante)'),
(2, 8, 'usuarios', 'DELETE', 21, NULL, NULL, '2025-08-12 22:56:10', NULL, 'Eliminación de usuario: testuser2@example.com (estudiante)'),
(3, 8, 'usuarios', 'DELETE', 19, NULL, NULL, '2025-08-12 22:56:25', NULL, 'Eliminación de usuario: test@test.com (estudiante)'),
(4, 8, 'estudiantes', 'UPDATE', NULL, NULL, NULL, '2025-08-17 23:12:13', NULL, 'Regeneración masiva de códigos de barras. 18 códigos regenerados.'),
(5, 9, 'usuarios', 'UPDATE', 38, NULL, NULL, '2025-08-18 18:57:32', NULL, 'RECHAZAR estudiante: Andresasasasa adasdasdas'),
(6, 9, 'usuarios', 'UPDATE', 18, NULL, NULL, '2025-08-19 17:13:02', NULL, 'SUSPENSIÓN: SofÝa Isabel MartÝnez Silva. Motivo: me cae mal\n'),
(7, 9, 'usuarios', 'UPDATE', 16, NULL, NULL, '2025-08-19 17:14:06', NULL, 'SUSPENSIÓN: Ana MarÝa GarcÝa L¾pez. Motivo: aaaaaaa'),
(8, 9, 'usuarios', 'UPDATE', 27, NULL, NULL, '2025-08-20 04:18:25', NULL, 'SUSPENSIÓN: Isabella López Ramírez. Motivo: si\n'),
(9, 9, 'estudiantes', 'UPDATE', 33, NULL, NULL, '2025-08-20 04:23:13', NULL, 'Actualización de datos: Camila Andrea Vásquez Ruiz'),
(10, 9, 'estudiantes', 'UPDATE', 33, NULL, NULL, '2025-08-20 04:23:39', NULL, 'Actualización de datos: Camila Andrea Vásquez Ruiz'),
(11, 9, 'usuarios', 'UPDATE', 38, NULL, NULL, '2025-08-21 00:56:27', NULL, 'RE-VALIDAR usuario: Andresasasasa adasdasdas (re-validación desde estado rechazado)'),
(12, 9, 'usuarios', 'UPDATE', 37, NULL, NULL, '2025-08-21 00:56:33', NULL, 'RE-VALIDAR usuario: Andres adasdasdas (re-validación desde estado rechazado)'),
(13, 8, '', '', NULL, NULL, NULL, '2025-09-02 01:10:22', NULL, 'Estudiante Black Sabbath  validado. Validado automáticamente por admin@restaurante.com'),
(14, 8, '', '', NULL, NULL, NULL, '2025-09-30 02:14:53', NULL, 'Estudiante Nuevo Limite rechazado. Rechazado por admin@restaurante.com'),
(15, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-09-30 02:27:02', NULL, 'VALIDAR usuario: Sara Valentina valencia toro'),
(16, 8, 'usuarios', 'UPDATE', 136, NULL, NULL, '2025-09-30 02:27:12', NULL, 'RECHAZAR usuario: Test Limite'),
(17, 8, 'usuarios', 'DELETE', 139, NULL, NULL, '2025-09-30 02:27:22', NULL, 'Eliminación de usuario: limite22@test.com (estudiante)'),
(18, 8, 'usuarios', 'DELETE', 41, NULL, NULL, '2025-10-07 00:54:19', NULL, 'Eliminación de usuario: camilo323psadep@gmail.com (estudiante)'),
(19, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-11 01:21:37', NULL, 'Reinicio de contraseña: Sara Valentina valencia toro'),
(20, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-12 02:48:21', NULL, 'SUSPENSIÓN: Sara Valentina valencia toro. Motivo: undefined'),
(21, 8, 'estudiantes', 'UPDATE', NULL, NULL, NULL, '2025-10-12 03:19:00', NULL, 'Regeneración masiva de códigos de barras. 118 códigos regenerados.'),
(22, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-12 16:48:23', NULL, 'VALIDAR usuario: Sara Valentina valencia toro'),
(23, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-13 17:23:22', NULL, 'Reinicio de contraseña: Sara Valentina valencia toro'),
(24, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-13 17:23:27', NULL, 'SUSPENSIÓN: Sara Valentina valencia toro. Motivo: undefined'),
(25, 8, 'usuarios', 'UPDATE', 140, NULL, NULL, '2025-10-13 17:23:30', NULL, 'VALIDAR usuario: Sara Valentina valencia toro'),
(26, 8, 'usuarios', 'UPDATE', 141, NULL, NULL, '2025-10-13 17:40:31', NULL, 'VALIDAR usuario: Joseph Castañeda'),
(27, 9, 'usuarios', 'UPDATE', 43, NULL, NULL, '2025-10-13 18:56:45', NULL, 'Actualización de datos: Juan Andrés Correa Muños'),
(28, 9, 'usuarios', 'UPDATE', 44, NULL, NULL, '2025-10-13 18:57:07', NULL, 'Actualización de datos: Mariana Cadavid'),
(29, 8, 'usuarios', 'UPDATE', 142, NULL, NULL, '2025-10-13 19:32:15', NULL, 'VALIDAR usuario: Pablo r Borja'),
(30, 8, 'usuarios', 'CREATE', 143, NULL, NULL, '2025-10-13 19:35:25', NULL, 'Creación completa de usuario coordinador_convivencia: convivencia@gmail.com con estado validado'),
(31, 8, 'usuarios', 'UPDATE', 145, NULL, NULL, '2025-10-16 23:46:21', NULL, 'VALIDAR usuario: hittler O\'brian'),
(32, 8, 'usuarios', 'UPDATE', 256, NULL, NULL, '2025-10-20 06:07:09', NULL, 'VALIDAR usuario: Prueba 200 Ramírez Torres'),
(33, 8, 'usuarios', 'UPDATE', 327, NULL, NULL, '2025-10-21 01:13:07', NULL, 'VALIDAR usuario: valentina  uribe'),
(34, 8, 'usuarios', 'DELETE', 147, NULL, NULL, '2025-10-25 21:25:34', NULL, 'Eliminación de usuario: prueba91@test.com (estudiante)'),
(35, 8, 'usuarios', 'DELETE', 151, NULL, NULL, '2025-10-25 21:25:37', NULL, 'Eliminación de usuario: prueba95@test.com (estudiante)'),
(36, 8, 'usuarios', 'DELETE', 156, NULL, NULL, '2025-10-25 21:25:40', NULL, 'Eliminación de usuario: prueba100@test.com (estudiante)'),
(37, 8, 'usuarios', 'DELETE', 52, NULL, NULL, '2025-10-26 00:05:22', NULL, 'Eliminación de usuario: prueba8@prueba.com (estudiante)'),
(38, 8, 'usuarios', 'DELETE', 42, NULL, NULL, '2025-10-26 00:25:42', NULL, 'Eliminación de usuario: prueba@restaurante.com (estudiante)'),
(39, 8, 'usuarios', 'DELETE', 55, NULL, NULL, '2025-10-26 00:28:38', NULL, 'Eliminación de usuario: prueba11@prueba.com (estudiante)'),
(41, 1, 'usuarios', 'UPDATE', 7, NULL, NULL, '2025-10-30 16:26:19', NULL, 'VALIDAR usuario: Pablo andres Borja Quintero');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `configuraciones`
--

CREATE TABLE `configuraciones` (
  `id` int(11) NOT NULL,
  `clave` varchar(100) NOT NULL,
  `valor` text NOT NULL,
  `descripcion` text DEFAULT NULL,
  `fecha_modificacion` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `configuraciones`
--

INSERT INTO `configuraciones` (`id`, `clave`, `valor`, `descripcion`, `fecha_modificacion`) VALUES
(1, 'password_min_length', '8', 'Longitud m??nima de contrase??a', '2025-08-06 19:10:23'),
(2, 'password_require_alphanumeric', 'true', 'Requiere caracteres alfanum??ricos', '2025-08-06 19:10:23'),
(3, 'password_require_special', 'true', 'Requiere car??cter especial @', '2025-08-06 19:10:23'),
(4, 'max_faltas_consecutivas', '4', 'M??ximo de faltas consecutivas antes de suspensi??n', '2025-08-06 19:10:23'),
(5, 'email_recovery_enabled', 'true', 'Habilitar recuperaci??n por email', '2025-08-06 19:10:23'),
(6, 'token_expiration_hours', '24', 'Horas de expiraci??n del token de recuperaci??n', '2025-08-06 19:10:23');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `configuracion_institucional`
--

CREATE TABLE `configuracion_institucional` (
  `id` int(11) NOT NULL,
  `nombre_institucion` varchar(255) NOT NULL DEFAULT 'Instituci├│n Educativa San Antonio de Prado',
  `direccion` varchar(255) NOT NULL DEFAULT 'Cra. 77, 41 sur #02',
  `telefono` varchar(20) NOT NULL DEFAULT '3004154444',
  `nit` varchar(20) NOT NULL DEFAULT '901240123-4',
  `rector` varchar(255) DEFAULT 'Dr. José Martinez',
  `coordinador` varchar(255) DEFAULT 'Lic. Mario González',
  `email` varchar(255) DEFAULT 'contacto@iesanantoniodeprado.edu.co',
  `limite_cupos_restaurante` int(11) NOT NULL DEFAULT 270,
  `logo_url` varchar(255) DEFAULT '/assets/images/logo-institucion.png',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Volcado de datos para la tabla `configuracion_institucional`
--

INSERT INTO `configuracion_institucional` (`id`, `nombre_institucion`, `direccion`, `telefono`, `nit`, `rector`, `coordinador`, `email`, `limite_cupos_restaurante`, `logo_url`, `created_at`, `updated_at`) VALUES
(1, 'I.E. San Antonio de Prado', 'Cra. 77, 41 sur #02', '3004154444', '901240123-4', 'Rector General', 'Coordinador Académico', 'contacto@iestudent.edu.co', 270, '/assets/images/logo-institucion.png', '2025-10-30 15:33:18', '2025-10-30 15:33:18');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `estudiantes`
--

CREATE TABLE `estudiantes` (
  `id` int(11) NOT NULL,
  `usuario_id` int(11) NOT NULL,
  `matricula` varchar(50) DEFAULT NULL,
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
  `prioridad` int(11) DEFAULT 5 COMMENT 'Prioridad del estudiante: 1=Máxima, 5=Mínima',
  `qr_usado` tinyint(1) DEFAULT 0 COMMENT 'Indica si el QR del estudiante ya fue usado en pruebas'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `estudiantes`
--

INSERT INTO `estudiantes` (`id`, `usuario_id`, `matricula`, `nombre`, `apellidos`, `fecha_nacimiento`, `telefono`, `grado`, `jornada`, `estrato`, `codigo_qr`, `foto_perfil`, `faltas_consecutivas`, `grupo_etnico`, `es_desplazado`, `fecha_ingreso`, `observaciones`, `prioridad`, `qr_usado`) VALUES
(1, 6, 'EST001', 'Alejandro', 'Perez', '2010-01-01', '3505682284', 'Transición 5', '', 4, NULL, NULL, 0, 'ninguno', 0, NULL, NULL, 1, 0),
(2, 7, NULL, 'Pablo andres', 'Borja Quintero', '2006-05-07', '3002319659', '11°1', 'Mañana', 3, 'QR_EST_1761841537535_2', 'foto_perfil-1761842623701-781639605.jpg', 0, 'ninguno', 0, NULL, NULL, 3, 0);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `justificaciones`
--

CREATE TABLE `justificaciones` (
  `id` int(11) NOT NULL,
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
  `fecha_edicion` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mensajes`
--

CREATE TABLE `mensajes` (
  `id` int(11) NOT NULL,
  `emisor_id` int(11) NOT NULL,
  `receptor_id` int(11) NOT NULL,
  `asunto` varchar(255) NOT NULL,
  `mensaje` text NOT NULL,
  `fecha_envio` timestamp NOT NULL DEFAULT current_timestamp(),
  `leido` tinyint(1) DEFAULT 0,
  `tipo` enum('individual','masivo') DEFAULT 'individual'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `sesiones_trabajo`
--

CREATE TABLE `sesiones_trabajo` (
  `id` int(11) NOT NULL,
  `usuario_id` int(11) NOT NULL,
  `fecha` date NOT NULL,
  `hora_inicio` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `hora_fin` timestamp NULL DEFAULT NULL,
  `total_horas` decimal(4,2) DEFAULT NULL,
  `estudiantes_atendidos` int(11) DEFAULT 0,
  `tipo_sesion` enum('alfabetizacion','docencia','administrativa') DEFAULT 'alfabetizacion'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `suplentes`
--

CREATE TABLE `suplentes` (
  `id` int(11) NOT NULL,
  `nombres` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `grado` varchar(20) NOT NULL,
  `jornada` enum('mañana','tarde') NOT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `registrado_por` int(11) NOT NULL,
  `total_asistencias` int(11) DEFAULT 0,
  `activo` tinyint(1) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `suplentes`
--

INSERT INTO `suplentes` (`id`, `nombres`, `apellidos`, `grado`, `jornada`, `fecha_registro`, `registrado_por`, `total_asistencias`, `activo`) VALUES
(9, 'Andres Felipe', 'modelo', 'Once', 'tarde', '2025-08-17 22:39:04', 8, 1, 1);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `system_activities`
--

CREATE TABLE `system_activities` (
  `id` int(11) NOT NULL,
  `activity_type` varchar(50) NOT NULL,
  `description` text NOT NULL,
  `user_id` int(11) DEFAULT NULL,
  `user_role` varchar(20) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `system_activities`
--

INSERT INTO `system_activities` (`id`, `activity_type`, `description`, `user_id`, `user_role`, `metadata`, `created_at`) VALUES
(17, 'SYSTEM_START', 'Sistema de Restaurante Escolar iniciado exitosamente', NULL, 'system', NULL, '2025-09-01 05:34:47'),
(18, 'DATABASE_BACKUP', 'Respaldo automático de base de datos completado', NULL, 'system', NULL, '2025-09-01 05:19:47'),
(19, 'SYSTEM_HEALTH_CHECK', 'Verificación de salud del sistema completada', NULL, 'system', NULL, '2025-09-01 05:04:47'),
(20, 'STUDENT_REGISTERED', 'Estudiante Prueba 46 Hernández Pérez registrado en el sistema', NULL, 'secretary', NULL, '2025-08-26 12:38:47'),
(21, 'STUDENT_REGISTERED', 'Estudiante Prueba 58 Álvarez Torres registrado en el sistema', NULL, 'secretary', NULL, '2025-08-30 13:53:47'),
(22, 'STUDENT_REGISTERED', 'Estudiante Prueba 59 Rodríguez Fernández registrado en el sistema', NULL, 'secretary', NULL, '2025-08-28 22:04:47'),
(23, 'STUDENT_REGISTERED', 'Estudiante Prueba 60 Jiménez Gutiérrez registrado en el sistema', NULL, 'secretary', NULL, '2025-08-25 12:57:47'),
(24, 'STUDENT_REGISTERED', 'Estudiante Prueba 61 Hernández Moreno registrado en el sistema', NULL, 'secretary', NULL, '2025-08-28 13:13:47'),
(25, 'ATTENDANCE_RECORD', '18 asistencias registradas en el sistema', NULL, 'scanner', NULL, '2025-09-01 05:13:47');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `system_config`
--

CREATE TABLE `system_config` (
  `id` int(11) NOT NULL,
  `config_key` varchar(100) NOT NULL,
  `config_value` text NOT NULL,
  `description` text DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `system_config`
--

INSERT INTO `system_config` (`id`, `config_key`, `config_value`, `description`, `updated_at`) VALUES
(5, 'last_backup', '2025-09-01T06:04:47.464Z', 'Fecha y hora del último respaldo', '2025-09-01 06:04:47'),
(6, 'system_version', '1.0.0', 'Versión actual del sistema', '2025-09-01 06:04:47'),
(7, 'database_status', 'active', 'Estado de la base de datos', '2025-09-01 06:04:47'),
(8, 'server_status', 'online', 'Estado del servidor', '2025-09-01 06:04:47'),
(9, 'max_students', '270', 'LÝmite mßximo de estudiantes que se pueden registrar', '2025-09-08 02:13:31');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `id` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `matricula` varchar(50) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `rol` enum('estudiante','alfabetizador','docente','secretaria','coordinador_convivencia','admin') NOT NULL,
  `estado` enum('pendiente','validado','rechazado','suspendido') DEFAULT 'pendiente',
  `motivo_rechazo` text DEFAULT NULL,
  `motivo_suspension` text DEFAULT NULL,
  `fecha_registro` timestamp NOT NULL DEFAULT current_timestamp(),
  `ultimo_login` timestamp NULL DEFAULT NULL,
  `token_recuperacion` varchar(255) DEFAULT NULL,
  `token_expiracion` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `usuarios`
--

INSERT INTO `usuarios` (`id`, `email`, `matricula`, `password`, `rol`, `estado`, `motivo_rechazo`, `motivo_suspension`, `fecha_registro`, `ultimo_login`, `token_recuperacion`, `token_expiracion`) VALUES
(1, 'admin@iestudent.edu.co', 'ADMIN001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'admin', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(2, 'secretaria@iestudent.edu.co', 'SEC001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'secretaria', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(3, 'coordinacion@restaurante.com', 'COORD001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'coordinador_convivencia', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(4, 'alfabetizador@restaurante.com', 'ALF001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'alfabetizador', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(5, 'docente@restaurante.com', 'DOC001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'docente', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(6, 'estudiante@restaurante.com', 'EST001', '$2b$12$UpZVxPsDwtB2BZTLY9N/cOs/6qlDdYpxHVYAdXL6NcECAn5BJqJvq', 'estudiante', 'validado', NULL, NULL, '2025-10-30 15:33:18', NULL, NULL, NULL),
(7, 'rythunder14@gmail.com', '170059', '$2b$10$wgeH9JoM.ZTFvVtkFJJKIuiNW1erDNf.33C2J4JyKYzN6Y7l0/Gh2', 'estudiante', 'validado', NULL, NULL, '2025-10-30 16:25:37', NULL, NULL, NULL);

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `acudientes`
--
ALTER TABLE `acudientes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `estudiante_id` (`estudiante_id`),
  ADD UNIQUE KEY `cedula` (`cedula`);

--
-- Indices de la tabla `asistencias`
--
ALTER TABLE `asistencias`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_asistencia` (`estudiante_id`,`fecha`),
  ADD KEY `registrado_por` (`registrado_por`),
  ADD KEY `idx_asistencias_fecha` (`fecha`),
  ADD KEY `idx_asistencias_estudiante` (`estudiante_id`),
  ADD KEY `idx_rechazado` (`rechazado`,`estudiante_id`,`fecha`);

--
-- Indices de la tabla `asistencias_suplentes`
--
ALTER TABLE `asistencias_suplentes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_asistencia_suplente` (`suplente_id`,`fecha`),
  ADD KEY `registrado_por` (`registrado_por`),
  ADD KEY `idx_asistencias_suplentes_fecha` (`fecha`);

--
-- Indices de la tabla `auditoria`
--
ALTER TABLE `auditoria`
  ADD PRIMARY KEY (`id`),
  ADD KEY `usuario_id` (`usuario_id`),
  ADD KEY `idx_auditoria_fecha` (`fecha_accion`);

--
-- Indices de la tabla `configuraciones`
--
ALTER TABLE `configuraciones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `clave` (`clave`);

--
-- Indices de la tabla `configuracion_institucional`
--
ALTER TABLE `configuracion_institucional`
  ADD PRIMARY KEY (`id`);

--
-- Indices de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `usuario_id` (`usuario_id`),
  ADD UNIQUE KEY `codigo_barras` (`codigo_qr`),
  ADD KEY `idx_estudiantes_prioridad` (`jornada`,`grado`,`grupo_etnico`,`es_desplazado`,`estrato`),
  ADD KEY `idx_estudiantes_usuario_id` (`usuario_id`),
  ADD KEY `idx_estudiantes_grado_jornada` (`grado`,`jornada`),
  ADD KEY `idx_estudiantes_estrato` (`estrato`),
  ADD KEY `idx_estudiantes_nombre_apellidos` (`nombre`,`apellidos`);

--
-- Indices de la tabla `justificaciones`
--
ALTER TABLE `justificaciones`
  ADD PRIMARY KEY (`id`),
  ADD KEY `estudiante_id` (`estudiante_id`),
  ADD KEY `revisado_por` (`revisado_por`),
  ADD KEY `idx_justificaciones_estado` (`estado`),
  ADD KEY `fk_justificaciones_editado_por` (`editado_por`);

--
-- Indices de la tabla `mensajes`
--
ALTER TABLE `mensajes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `emisor_id` (`emisor_id`),
  ADD KEY `idx_mensajes_receptor` (`receptor_id`);

--
-- Indices de la tabla `sesiones_trabajo`
--
ALTER TABLE `sesiones_trabajo`
  ADD PRIMARY KEY (`id`),
  ADD KEY `usuario_id` (`usuario_id`),
  ADD KEY `idx_sesiones_usuario_fecha` (`usuario_id`,`fecha`);

--
-- Indices de la tabla `suplentes`
--
ALTER TABLE `suplentes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `registrado_por` (`registrado_por`),
  ADD KEY `idx_suplentes_grado` (`grado`);

--
-- Indices de la tabla `system_activities`
--
ALTER TABLE `system_activities`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_activity_type` (`activity_type`),
  ADD KEY `idx_created_at` (`created_at`),
  ADD KEY `idx_user_id` (`user_id`);

--
-- Indices de la tabla `system_config`
--
ALTER TABLE `system_config`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `config_key` (`config_key`),
  ADD UNIQUE KEY `idx_config_key` (`config_key`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `matricula` (`matricula`),
  ADD KEY `idx_usuarios_estado` (`estado`),
  ADD KEY `idx_usuarios_rol` (`rol`),
  ADD KEY `idx_usuarios_rol_estado` (`rol`,`estado`),
  ADD KEY `idx_usuarios_email` (`email`),
  ADD KEY `idx_usuarios_fecha_registro` (`fecha_registro`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `acudientes`
--
ALTER TABLE `acudientes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `asistencias`
--
ALTER TABLE `asistencias`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `asistencias_suplentes`
--
ALTER TABLE `asistencias_suplentes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT de la tabla `auditoria`
--
ALTER TABLE `auditoria`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=42;

--
-- AUTO_INCREMENT de la tabla `configuraciones`
--
ALTER TABLE `configuraciones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `configuracion_institucional`
--
ALTER TABLE `configuracion_institucional`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT de la tabla `justificaciones`
--
ALTER TABLE `justificaciones`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `mensajes`
--
ALTER TABLE `mensajes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `sesiones_trabajo`
--
ALTER TABLE `sesiones_trabajo`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `suplentes`
--
ALTER TABLE `suplentes`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT de la tabla `system_activities`
--
ALTER TABLE `system_activities`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=26;

--
-- AUTO_INCREMENT de la tabla `system_config`
--
ALTER TABLE `system_config`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `acudientes`
--
ALTER TABLE `acudientes`
  ADD CONSTRAINT `acudientes_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `asistencias`
--
ALTER TABLE `asistencias`
  ADD CONSTRAINT `asistencias_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asistencias_ibfk_2` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`);

--
-- Filtros para la tabla `asistencias_suplentes`
--
ALTER TABLE `asistencias_suplentes`
  ADD CONSTRAINT `asistencias_suplentes_ibfk_1` FOREIGN KEY (`suplente_id`) REFERENCES `suplentes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `asistencias_suplentes_ibfk_2` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`);

--
-- Filtros para la tabla `auditoria`
--
ALTER TABLE `auditoria`
  ADD CONSTRAINT `auditoria_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL;

--
-- Filtros para la tabla `estudiantes`
--
ALTER TABLE `estudiantes`
  ADD CONSTRAINT `estudiantes_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `justificaciones`
--
ALTER TABLE `justificaciones`
  ADD CONSTRAINT `fk_justificaciones_editado_por` FOREIGN KEY (`editado_por`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `justificaciones_ibfk_1` FOREIGN KEY (`estudiante_id`) REFERENCES `estudiantes` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `justificaciones_ibfk_2` FOREIGN KEY (`revisado_por`) REFERENCES `usuarios` (`id`);

--
-- Filtros para la tabla `mensajes`
--
ALTER TABLE `mensajes`
  ADD CONSTRAINT `mensajes_ibfk_1` FOREIGN KEY (`emisor_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `mensajes_ibfk_2` FOREIGN KEY (`receptor_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `sesiones_trabajo`
--
ALTER TABLE `sesiones_trabajo`
  ADD CONSTRAINT `sesiones_trabajo_ibfk_1` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE;

--
-- Filtros para la tabla `suplentes`
--
ALTER TABLE `suplentes`
  ADD CONSTRAINT `suplentes_ibfk_1` FOREIGN KEY (`registrado_por`) REFERENCES `usuarios` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
