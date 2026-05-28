import { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import menusByRole from '../config/menusByRole';

// Hook personalizado para obtener el menú según el rol del usuario
export const useMenuByRole = () => {
  const [menuItems, setMenuItems] = useState({ items: [] });
  const { user } = useContext(AuthContext);

  useEffect(() => {
    if (user && user.rol) {
      const role = user.rol;

      // Obtener el menú correspondiente al rol
      const roleMenu = menusByRole[role];
      
      if (roleMenu) {
        setMenuItems(roleMenu);
        console.log(`Menú cargado para rol: ${role}`, roleMenu);
      } else {
        // Menú por defecto si el rol no existe
        console.warn(`Rol no reconocido: ${role}`);
        setMenuItems(menusByRole.estudiante); // Menú más restrictivo por defecto
      }
    } else {
      // Si no hay información del usuario
      console.warn('No hay información del usuario disponible');
      setMenuItems({ items: [] });
    }
  }, [user]);

  return { menuItems, userRole: user?.rol };
};

// Función auxiliar para verificar si el usuario tiene acceso a una ruta específica
export const hasAccessToRoute = (route, userRole) => {
  if (!userRole || !route) return false;

  // Rutas públicas que siempre están permitidas
  const publicRoutes = ['/app/dashboard', '/login', '/register'];
  
  // Rutas adicionales para secretaria
  const secretaryRoutes = [
    '/app/estudiantes/gestion',
    '/app/estudiantes/pendientes',
    '/app/estudiantes/validados',
    '/app/estudiantes/rechazados',
    '/app/qr-codes',
    '/app/justificaciones/pendientes',
    '/app/justificaciones/aprobadas',
    '/app/justificaciones/rechazadas',
    '/app/alfabetizadores/horas',
    '/app/alfabetizadores/sesiones',
    '/app/reportes/historial-completo',
    '/app/reportes/analisis'
  ];  if (publicRoutes.includes(route)) {
    return true;
  }

  // El administrador tiene acceso a TODAS las rutas
  if (userRole === 'admin') {
    console.log(`Admin tiene acceso total a: ${route}`);
    return true;
  }

  // Si es secretaria, verificar rutas adicionales
  if (userRole === 'secretaria' && secretaryRoutes.includes(route)) {
    return true;
  }

  const roleMenu = menusByRole[userRole];
  if (!roleMenu) return false;

  // Función recursiva para buscar la ruta en el menú
    // Permite rutas con parámetros dinámicos tipo /ruta/:id
    const matchRoute = (menuUrl, currentRoute) => {
      if (!menuUrl) return false;
      // Si la ruta del menú tiene :id, compara solo el inicio
      if (menuUrl.includes(':id')) {
        const baseMenuUrl = menuUrl.split('/:id')[0];
        return currentRoute.startsWith(baseMenuUrl + '/');
      }
      return menuUrl === currentRoute;
    };

    const findRoute = (items) => {
      for (const item of items) {
        if (matchRoute(item.url, route)) return true;
        if (item.children && findRoute(item.children)) return true;
      }
      return false;
    };

  return findRoute(roleMenu.items);
};

// Función para obtener rutas permitidas según el rol
export const getAllowedRoutes = (userRole) => {
  if (!userRole) return [];

  const roleMenu = menusByRole[userRole];
  if (!roleMenu) return [];

  const routes = [];

  // Función recursiva para extraer todas las rutas
  const extractRoutes = (items) => {
    for (const item of items) {
      if (item.url) {
        routes.push(item.url);
      }
      if (item.children) {
        extractRoutes(item.children);
      }
    }
  };

  extractRoutes(roleMenu.items);
  return routes;
};

export default useMenuByRole;
