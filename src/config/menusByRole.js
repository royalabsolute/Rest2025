// Configuración de menús por rol
const menusByRole = {
  estudiante: {
    items: [
      {
        id: 'navigation',
        title: 'Mi Panel',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Mi Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/estudiante'
          },
          {
            id: 'mi-perfil',
            title: 'Mi Perfil',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'person',
            url: '/app/mi-perfil'
          },
          {
            id: 'mis-asistencias',
            title: 'Mis Asistencias',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'event_available',
            url: '/app/mis-asistencias'
          },
          {
            id: 'generar-qr',
            title: 'Mi Código QR',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code',
            url: '/app/generar-qr'
          },
          {
            id: 'mis-justificaciones',
            title: 'Mis Justificaciones',
            type: 'collapse',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            children: [
              {
                id: 'crear-justificacion',
                title: 'Crear Justificación',
                type: 'item',
                url: '/app/justificaciones/crear'
              },
              {
                id: 'mis-justificaciones-lista',
                title: 'Ver Mis Justificaciones',
                type: 'item',
                url: '/app/justificaciones/mis-justificaciones'
              }
            ]
          }
        ]
      }
    ]
  },

  alfabetizador: {
    items: [
      {
        id: 'navigation',
        title: 'Panel Alfabetizador',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/alfabetizador'
          },
          {
            id: 'asistencia',
            title: 'Control de Asistencia',
            type: 'collapse',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code_scanner',
            children: [
              {
                id: 'scanner',
                title: 'Escanear Código QR',
                type: 'item',
                url: '/app/asistencia/scanner'
              },
              {
                id: 'suplentes',
                title: 'Registro de Suplentes',
                type: 'item',
                url: '/app/asistencia/suplentes'
              },
              {
                id: 'historial-completo',
                title: 'Historial Completo',
                type: 'item',
                url: '/app/asistencia/historial'
              }
            ]
          },
          {
            id: 'estudiantes-consulta',
            title: 'Consultar Estudiantes',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'school',
            url: '/app/estudiantes/consulta'
          }
        ]
      }
    ]
  },

  docente: {
    items: [
      {
        id: 'navigation',
        title: 'Panel Docente',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/docente'
          },
          {
            id: 'asistencia',
            title: 'Control de Asistencia',
            type: 'collapse',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code_scanner',
            children: [
              {
                id: 'scanner',
                title: 'Escanear Código QR',
                type: 'item',
                url: '/app/asistencia/scanner'
              },
              {
                id: 'suplentes',
                title: 'Registro de Suplentes',
                type: 'item',
                url: '/app/asistencia/suplentes'
              },
              {
                id: 'historial-completo',
                title: 'Historial Completo',
                type: 'item',
                url: '/app/asistencia/historial'
              }
            ]
          },
          {
            id: 'estudiantes-consulta',
            title: 'Consultar Estudiantes',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'school',
            url: '/app/estudiantes/consulta'
          }
        ]
      }
    ]
  },

  secretaria: {
    items: [
      {
        id: 'navigation',
        title: 'Panel Secretaría',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/secretaria'
          }
        ]
      },
      {
        id: 'gestion',
        title: 'GESTIÓN',
        subtitle: 'Administración del Sistema',
        type: 'group',
        icon: 'icon-ui',
        children: [
          {
            id: 'estudiantes',
            title: 'Gestión de Estudiantes',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'school',
            url: '/app/estudiantes/gestion'
          },
          {
            id: 'qr-codes',
            title: 'Códigos QR',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code',
            url: '/app/qr-codes'
          },
          {
            id: 'justificaciones',
            title: 'Gestión de Justificaciones',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/justificaciones'
          },
          {
            id: 'alfabetizadores',
            title: 'Gestión de Alfabetizadores',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'schedule',
            url: '/app/alfabetizadores'
          }
        ]
      },
      {
        id: 'reportes',
        title: 'REPORTES Y ANÁLISIS',
        subtitle: 'Análisis Completo Del Sistema',
        type: 'group',
        icon: 'icon-pages',
        children: [
          {
            id: 'historial-completo',
            title: 'Historial Completo',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/reportes/historial-completo'
          },
          {
            id: 'reportes-analisis',
            title: 'Reportes y Análisis',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'analytics',
            url: '/app/reportes/analisis'
          }
        ]
      }
    ]
  },

  // Coordinador de Convivencia tiene los MISMOS permisos que Secretaría
  coordinador_convivencia: {
    items: [
      {
        id: 'navigation',
        title: 'PANEL COORDINADOR',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/secretaria'
          }
        ]
      },
      {
        id: 'gestion',
        title: 'GESTIÓN',
        subtitle: 'Administración del Sistema',
        type: 'group',
        icon: 'icon-ui',
        children: [
          {
            id: 'estudiantes',
            title: 'Gestión de Estudiantes',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'school',
            url: '/app/estudiantes/gestion'
          },
          {
            id: 'qr-codes',
            title: 'Códigos QR',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code',
            url: '/app/qr-codes'
          },
          {
            id: 'justificaciones',
            title: 'Gestión de Justificaciones',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/justificaciones'
          },
          {
            id: 'alfabetizadores',
            title: 'Gestión de Alfabetizadores',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'schedule',
            url: '/app/alfabetizadores'
          }
        ]
      },
      {
        id: 'reportes',
        title: 'REPORTES Y ANÁLISIS',
        subtitle: 'Análisis Completo Del Sistema',
        type: 'group',
        icon: 'icon-pages',
        children: [
          {
            id: 'historial-completo',
            title: 'Historial Completo',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/reportes/historial-completo'
          },
          {
            id: 'reportes-analisis',
            title: 'Reportes y Análisis',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'analytics',
            url: '/app/reportes/analisis'
          }
        ]
      }
    ]
  },

  admin: {
    items: [
      {
        id: 'navigation',
        title: 'Panel Administrador',
        type: 'group',
        icon: 'icon-navigation',
        children: [
          {
            id: 'dashboard',
            title: 'Dashboard',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'dashboard',
            url: '/app/dashboard/admin'
          }
        ]
      },
      {
        id: 'gestion',
        title: 'GESTIÓN COMPLETA',
        subtitle: 'Administración Total del Sistema',
        type: 'group',
        icon: 'icon-ui',
        children: [
          {
            id: 'estudiantes-completo',
            title: 'Gestión de Estudiantes',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'school',
            url: '/app/estudiantes/gestion'
          },
          {
            id: 'qr-codes',
            title: 'Gestión de QR',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code',
            url: '/app/qr-codes'
          },
          {
            id: 'justificaciones',
            title: 'Todas las Justificaciones',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/justificaciones'
          },
          {
            id: 'asistencia-admin',
            title: 'Control de Asistencia',
            type: 'collapse',
            icon: 'material-icons-two-tone',
            iconname: 'qr_code_scanner',
            children: [
              {
                id: 'scanner',
                title: 'Escanear Código QR',
                type: 'item',
                url: '/app/asistencia/scanner'
              },
              {
                id: 'suplentes',
                title: 'Registro de Suplentes',
                type: 'item',
                url: '/app/asistencia/suplentes'
              }
            ]
          },
          {
            id: 'alfabetizadores-admin',
            title: 'Gestión de Alfabetizadores',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'schedule',
            url: '/app/alfabetizadores'
          }
        ]
      },
      {
        id: 'reportes',
        title: 'REPORTES Y ANÁLISIS',
        subtitle: 'Análisis Completo del Sistema',
        type: 'group',
        icon: 'icon-pages',
        children: [
          {
            id: 'historial-completo',
            title: 'Historial Completo',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'assignment',
            url: '/app/reportes/historial-completo'
          },
          {
            id: 'reportes-analisis',
            title: 'Reportes y Análisis',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'analytics',
            url: '/app/reportes/analisis'
          }
        ]
      },
      {
        id: 'admin-tools',
        title: 'HERRAMIENTAS ADMIN',
        subtitle: 'Configuración y Mantenimiento',
        type: 'group',
        icon: 'icon-other',
        children: [
          {
            id: 'admin-config',
            title: 'Configuración del Sistema',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'settings',
            url: '/app/configuracion'
          },
          {
            id: 'admin-backup',
            title: 'Respaldo de Datos',
            type: 'item',
            icon: 'material-icons-two-tone',
            iconname: 'backup',
            url: '/app/respaldos'
          }
        ]
      }
    ]
  }
};

export default menusByRole;
