// Menu configuration for Restaurante Escolar
const menuItems = {
  items: [
    {
      id: 'navigation',
      title: 'Navegación',
      type: 'group',
      icon: 'icon-navigation',
      children: [
        {
          id: 'dashboard',
          title: 'Dashboard',
          type: 'item',
          icon: 'material-icons-two-tone',
          iconname: 'dashboard',
          url: '/dashboard'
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
              url: '/asistencia/scanner'
            },
            {
              id: 'suplentes',
              title: 'Registro de Suplentes',
              type: 'item',
              url: '/asistencia/suplentes'
            },
            {
              id: 'historial-completo',
              title: 'Historial Completo',
              type: 'item',
              url: '/reportes/historial-completo'
            }
          ]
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
          title: 'Estudiantes',
          type: 'collapse',
          icon: 'material-icons-two-tone',
          iconname: 'school',
          children: [
            {
              id: 'estudiantes-lista',
              title: 'Lista de Estudiantes',
              type: 'item',
              url: '/estudiantes'
            },
            {
              id: 'estudiantes-nuevo',
              title: 'Nuevo Estudiante',
              type: 'item',
              url: '/estudiantes/nuevo'
            },
            {
              id: 'codigos-qr',
              title: 'Códigos QR',
              type: 'item',
              url: '/estudiantes/codigos'
            }
          ]
        },
        {
          id: 'usuarios',
          title: 'Gestión de Usuarios',
          type: 'item',
          icon: 'material-icons-two-tone',
          iconname: 'people',
          url: '/usuarios'
        },
        {
          id: 'justificaciones',
          title: 'Justificaciones',
          type: 'collapse',
          icon: 'material-icons-two-tone',
          iconname: 'assignment',
          children: [
            {
              id: 'justificaciones-pendientes',
              title: 'Pendientes',
              type: 'item',
              url: '/justificaciones/pendientes'
            },
            {
              id: 'justificaciones-aprobadas',
              title: 'Aprobadas',
              type: 'item',
              url: '/justificaciones/aprobadas'
            },
            {
              id: 'justificaciones-rechazadas',
              title: 'Rechazadas',
              type: 'item',
              url: '/justificaciones/rechazadas'
            }
          ]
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
          url: '/reportes/historial-completo'
        },
        {
          id: 'reportes-analisis',
          title: 'Reportes y Análisis',
          type: 'item',
          icon: 'material-icons-two-tone',
          iconname: 'analytics',
          url: '/reportes/analisis'
        }
      ]
    }
  ]
};

export default menuItems;
