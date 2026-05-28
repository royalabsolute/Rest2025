import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
  Alert,
  Avatar,
  Skeleton
} from '@mui/material';
import {
  Search as SearchIcon,
  CheckCircle as ValidateIcon,
  Cancel as RejectIcon,
  Edit as EditIcon,
  Visibility as ViewIcon,
  Delete as DeleteIcon,
  LockReset as ResetIcon,
  Block as SuspendIcon,
  School as SchoolIcon,
  Email as EmailIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon
} from '@mui/icons-material';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';
import { useAuth } from '../../hooks/useAuth';
import ApiService from '../../services/ApiService';
import { getProfilePhotoUrl } from '../../utils/imageUtils';
import GRADOS from '../../config/grados';

// 🔥 SKELETON LOADER - Optimizado con memo
const TableRowSkeleton = memo(() => (
  <TableRow>
    <TableCell>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="60%" height={24} />
          <Skeleton variant="text" width="40%" height={16} />
        </Box>
      </Box>
    </TableCell>
    <TableCell>
      <Skeleton variant="text" width="80%" height={20} />
      <Skeleton variant="text" width="60%" height={16} />
    </TableCell>
    <TableCell>
      <Skeleton variant="text" width="50%" height={20} />
    </TableCell>
    <TableCell>
      <Skeleton variant="rounded" width={80} height={24} sx={{ borderRadius: '12px' }} />
    </TableCell>
    <TableCell>
      <Skeleton variant="text" width="70%" height={20} />
    </TableCell>
    <TableCell>
      <Skeleton variant="text" width="30%" height={20} />
    </TableCell>
    <TableCell>
      <Skeleton variant="rounded" width={90} height={28} sx={{ borderRadius: '16px' }} />
    </TableCell>
    <TableCell align="center">
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="circular" width={36} height={36} />
        <Skeleton variant="circular" width={36} height={36} />
      </Box>
    </TableCell>
  </TableRow>
));

TableRowSkeleton.displayName = 'TableRowSkeleton';

// 🔥 SKELETON PARA TARJETAS DE ESTADÍSTICAS
const StatCardSkeleton = memo(() => (
  <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
    <CardContent sx={{ textAlign: 'center', py: 2 }}>
      <Skeleton variant="text" width="60%" height={40} sx={{ mx: 'auto', mb: 1 }} />
      <Skeleton variant="text" width="80%" height={20} sx={{ mx: 'auto' }} />
    </CardContent>
  </Card>
));

StatCardSkeleton.displayName = 'StatCardSkeleton';

const GestionUnificada = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError } = useNotification();
  const { user } = useAuth();
  // Removed unused endpoints from useRoleBasedApi

  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [selectedUser, setSelectedUser] = useState(null);
  const [usingTestData, setUsingTestData] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [editData, setEditData] = useState({
    nombre: '',
    apellidos: '',
    email: '',
    telefono: '',
    grado: '',
    jornada: '',
    estrato: ''
  });
  const [stats, setStats] = useState({
    pendientes: 0,
    validados: 0,
    rechazados: 0,
    suspendidos: 0,
    total: 0
  });
  
  // Estados para paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(50);
  
  // Timer para búsqueda con debounce
  const [searchTimer, setSearchTimer] = useState(null);

  useEffect(() => {
    cargarDatosOptimizados();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, filtroEstado]);

  // Debounce para búsqueda en tiempo real
  useEffect(() => {
    if (searchTimer) {
      clearTimeout(searchTimer);
    }

    const timer = setTimeout(() => {
      if (currentPage === 1) {
        cargarDatosOptimizados();
      } else {
        setCurrentPage(1); // Resetear a página 1 cuando busque
      }
    }, 500); // 500ms de delay

    setSearchTimer(timer);

    return () => {
      if (timer) clearTimeout(timer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Nueva función optimizada con búsqueda en backend
  const cargarDatosOptimizados = async () => {
    try {
      setLoading(true);

      await ApiService.initialize();

      // Determinar endpoint según rol
      let endpoint = '';
      if (user?.rol === 'admin') {
        endpoint = '/admin/users/search';
      } else if (user?.rol === 'secretaria' || user?.rol === 'coordinador_convivencia') {
        endpoint = '/secretary/users/search';
      } else {
        // Rol no autorizado, usar datos de prueba
        setUsingTestData(true);
        setUsuarios([]);
        setLoading(false);
        return;
      }

      // Construir query params
      const params = new URLSearchParams({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
        estado: filtroEstado !== 'todos' ? filtroEstado : ''
      });

      const response = await ApiService.get(`${endpoint}?${params.toString()}`);

      if (response && response.status === 'SUCCESS') {
        const { data, pagination } = response;
        
        setUsuarios(data);
        setTotalPages(pagination.totalPages);
        setTotalItems(pagination.totalItems);
        setCurrentPage(pagination.currentPage);
        setUsingTestData(false);

        // Calcular estadísticas desde el total de items
        await cargarEstadisticasGenerales();
      } else {
        showError('No se pudieron cargar los datos');
        setUsingTestData(true);
      }

    } catch (error) {
      console.error('Error al cargar datos:', error);
      showError('Error al cargar los datos');
      setUsingTestData(true);
    } finally {
      setLoading(false);
    }
  };

  // Cargar estadísticas generales (sin paginación)
  const cargarEstadisticasGenerales = async () => {
    try {
      let endpoint = '';
      if (user?.rol === 'admin') {
        endpoint = '/admin/users/search';
      } else if (user?.rol === 'secretaria' || user?.rol === 'coordinador_convivencia') {
        endpoint = '/secretary/users/search';
      } else {
        return;
      }

      // Hacer una búsqueda con limit=1 solo para obtener totales por estado
      const estados = ['pendiente', 'validado', 'rechazado', 'suspendido'];
      const estadisticas = { total: 0, pendientes: 0, validados: 0, rechazados: 0, suspendidos: 0 };

      for (const estado of estados) {
        const params = new URLSearchParams({
          page: 1,
          limit: 1,
          estado: estado
        });

        const response = await ApiService.get(`${endpoint}?${params.toString()}`);
        
        if (response && response.status === 'SUCCESS') {
          const count = response.pagination.totalItems;
          estadisticas.total += count;
          
          switch (estado) {
            case 'pendiente':
              estadisticas.pendientes = count;
              break;
            case 'validado':
              estadisticas.validados = count;
              break;
            case 'rechazado':
              estadisticas.rechazados = count;
              break;
            case 'suspendido':
              estadisticas.suspendidos = count;
              break;
            default:
              break;
          }
        }
      }

      setStats(estadisticas);
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  // Funciones aplicarFiltros y calcularEstadisticas eliminadas
  // Ahora se hace todo en el backend con búsqueda optimizada

  // 🚀 OPTIMIZACIÓN: useCallback para evitar re-creación de funciones
  const handleViewDetails = useCallback((usuario) => {
    setSelectedUser(usuario);
    setViewModalOpen(true);
  }, []);

  const handleEdit = useCallback((usuario) => {
    setSelectedUser(usuario);
    setEditData({
      nombre: usuario.nombre || '',
      apellidos: usuario.apellidos || '',
      email: usuario.email || '',
      telefono: usuario.telefono || '',
      grado: usuario.grado || '',
      jornada: usuario.jornada || '',
      estrato: usuario.estrato || ''
    });
    setEditModalOpen(true);
  }, []);

  // 🚀 OPTIMIZACIÓN: useCallback para handleAction
  const handleAction = useCallback(async (usuario, action) => {
    try {
      const studentId = usuario.usuario_id || usuario.id || usuario.userId;

      if (!studentId) {
        throw new Error('No se pudo determinar el ID del usuario');
      }

      const baseUrl = user?.rol === 'admin' ? '/admin' : '/secretary';
      let endpoint = '';
      let method = 'POST';
      let body = {};

      switch (action) {
        case 'validate':
          if (usuario.rol === 'estudiante') {
            endpoint = `/secretary/students/${studentId}/validate`;
          } else {
            endpoint = `${baseUrl}/users/${studentId}`;
            method = 'PUT';
            body = { estado: 'validado', comentario: `Validado por ${user?.email}` };
            break;
          }
          method = 'PUT';
          body = { accion: 'validar', comentario: `Validado automáticamente por ${user?.email}` };
          break;
        case 'reject':
          if (usuario.rol === 'estudiante') {
            endpoint = `/secretary/students/${studentId}/validate`;
          } else {
            endpoint = `${baseUrl}/users/${studentId}`;
            method = 'PUT';
            body = { estado: 'rechazado', comentario: `Rechazado por ${user?.email}` };
            break;
          }
          method = 'PUT';
          body = { accion: 'rechazar', comentario: `Rechazado por ${user?.email}` };
          break;
        case 'suspend':
          if (usuario.rol === 'estudiante') {
            endpoint = `/secretary/students/${studentId}/suspend`;
          } else {
            endpoint = `${baseUrl}/users/${studentId}`;
            method = 'PUT';
            body = { estado: 'suspendido', comentario: `Suspendido por ${user?.email}` };
            break;
          }
          method = 'PUT';
          body = { comentario: `Suspendido por ${user?.email}` };
          break;
        case 'delete':
          // 🔒 Mostrar diálogo de confirmación antes de eliminar
          setUserToDelete(usuario);
          setDeleteConfirmOpen(true);
          return; // Salir sin ejecutar la eliminación todavía
        case 'reset':
          if (usuario.rol === 'estudiante') {
            endpoint = `/secretary/students/${studentId}/reset-password`;
            method = 'POST';
            body = {};
          } else {
            // Para otros usuarios, usar endpoint de admin si existe o mostrar mensaje
            showError('Reinicio de contraseña solo disponible para estudiantes');
            return;
          }
          break;
        default:
          return;
      }

      let response;
      if (method === 'GET') {
        response = await ApiService.get(endpoint);
      } else if (method === 'POST') {
        response = await ApiService.post(endpoint, body);
      } else if (method === 'PUT') {
        response = await ApiService.put(endpoint, body);
      } else if (method === 'DELETE') {
        response = await ApiService.delete(endpoint);
      }

      const actionMessages = {
        validate: `${usuario.nombre} ${usuario.apellidos} ha sido validado exitosamente`,
        reject: `${usuario.nombre} ${usuario.apellidos} ha sido rechazado`,
        suspend: `${usuario.nombre} ${usuario.apellidos} ha sido suspendido`,
        delete: `${usuario.nombre} ${usuario.apellidos} ha sido eliminado`,
        reset: `Contraseña de ${usuario.nombre} ${usuario.apellidos} reiniciada a su matrícula: ${usuario.matricula || 'N/A'}`
      };

      if (response && response.success !== false) {
        showSuccess(actionMessages[action] || 'Acción ejecutada exitosamente');
        cargarDatosOptimizados();
      } else {
        throw new Error(response?.message || 'Error en la respuesta del servidor');
      }
    } catch (error) {
      console.error('Error en handleAction:', error);
      let errorMessage = 'Error desconocido';
      
      if (error.response) {
        // Error de respuesta del servidor
        errorMessage = error.response.data?.message || 
                      error.response.data?.error || 
                      `Error ${error.response.status}: ${error.response.statusText}`;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showError(`Error al ejecutar la acción: ${errorMessage}`);
    }
  }, [user, showSuccess, showError, cargarDatosOptimizados]); // 🚀 Dependencias de useCallback

  // 🚀 OPTIMIZACIÓN: useCallback para guardarEdicion
  const guardarEdicion = useCallback(async () => {
    try {
      let endpoint;
      
      if (user?.rol === 'admin') {
        // Para admin usar la ruta de usuarios
        endpoint = `/admin/users/${selectedUser.usuario_id || selectedUser.id}`;
      } else {
        // Para secretary usar la ruta de estudiantes
        endpoint = `/secretary/students/${selectedUser.usuario_id || selectedUser.id}`;
      }

      await ApiService.put(endpoint, editData);
      showSuccess('Datos actualizados exitosamente');
      setEditModalOpen(false);
      cargarDatosOptimizados();
    } catch (error) {
      console.error('Error al actualizar datos:', error);
      showError('Error al actualizar los datos: ' + (error.message || 'Error desconocido'));
    }
  }, [user, selectedUser, editData, showSuccess, showError, cargarDatosOptimizados]); // 🚀 Dependencias

  // � NUEVA FUNCIÓN: Confirmar y ejecutar eliminación
  const confirmarEliminacion = useCallback(async () => {
    if (!userToDelete) return;

    try {
      const studentId = userToDelete.usuario_id || userToDelete.id || userToDelete.userId;
      const baseUrl = user?.rol === 'admin' ? '/admin' : '/secretary';
      const endpoint = `${baseUrl}/users/${studentId}`;

      const response = await ApiService.delete(endpoint);

      if (response && response.success !== false) {
        showSuccess(`${userToDelete.nombre} ${userToDelete.apellidos} ha sido eliminado`);
        setDeleteConfirmOpen(false);
        setUserToDelete(null);
        cargarDatosOptimizados();
      } else {
        throw new Error(response?.message || 'Error en la respuesta del servidor');
      }
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      let errorMessage = 'Error desconocido';
      
      if (error.response) {
        errorMessage = error.response.data?.message || 
                      error.response.data?.error || 
                      `Error ${error.response.status}: ${error.response.statusText}`;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showError(`Error al eliminar: ${errorMessage}`);
    }
  }, [userToDelete, user, showSuccess, showError, cargarDatosOptimizados]);

  // �🚀 OPTIMIZACIÓN: useMemo para getEstadoChip
  const getEstadoChip = useCallback((estado) => {
    const colores = {
      pendiente: 'warning',
      validado: 'success',
      rechazado: 'error',
      suspendido: 'secondary'
    };
    return <Chip label={estado} color={colores[estado] || 'default'} size="small" />;
  }, []); // Sin dependencias porque es función pura

  // � OPTIMIZACIÓN: useMemo para estilos de botones (evitar recreación)
  const buttonStyles = useMemo(() => ({
    view: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#2196f3',
      color: 'white',
      '&:hover': {
        bgcolor: '#1976d2',
        transform: 'scale(1.1)'
      }
    },
    edit: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#ff9800',
      color: 'white',
      '&:hover': {
        bgcolor: '#f57c00',
        transform: 'scale(1.1)'
      }
    },
    validate: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#4caf50',
      color: 'white',
      '&:hover': {
        bgcolor: '#388e3c',
        transform: 'scale(1.1)'
      }
    },
    reject: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#f44336',
      color: 'white',
      '&:hover': {
        bgcolor: '#d32f2f',
        transform: 'scale(1.1)'
      }
    },
    reset: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#9c27b0',
      color: 'white',
      '&:hover': {
        bgcolor: '#7b1fa2',
        transform: 'scale(1.1)'
      }
    },
    suspend: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#607d8b',
      color: 'white',
      '&:hover': {
        bgcolor: '#455a64',
        transform: 'scale(1.1)'
      }
    },
    delete: {
      borderRadius: 1.5,
      minWidth: 32,
      width: 32,
      height: 32,
      p: 0.5,
      transition: 'all 0.2s ease-in-out',
      bgcolor: '#e91e63',
      color: 'white',
      '&:hover': {
        bgcolor: '#c2185b',
        transform: 'scale(1.1)'
      }
    }
  }), []); // 🚀 useMemo sin dependencias - estilos estáticos

  // 🚀 OPTIMIZACIÓN: useCallback para getActionButtons
  const getActionButtons = useCallback((usuario) => {
    const buttons = [];
    const isAdmin = user?.rol === 'admin';
    
    // 🔒 PROTECCIÓN: No mostrar acciones si es cuenta admin
    const isAdminAccount = usuario.rol === 'admin';
    // 🔒 PROTECCIÓN: No permitir acciones sobre la propia cuenta
    const isSelfAccount = usuario.usuario_id === user?.id || usuario.id === user?.id;

    buttons.push(
      <Tooltip key="view" title="👁️ Ver detalles" arrow>
        <IconButton
          size="small"
          onClick={() => handleViewDetails(usuario)}
          sx={buttonStyles.view}
        >
          <ViewIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Tooltip>
    );

    // 🔒 PROTECCIÓN: No permitir editar cuentas admin (excepto la propia)
    if (!isAdminAccount || isSelfAccount) {
      buttons.push(
        <Tooltip key="edit" title="✏️ Editar datos" arrow>
          <IconButton
            size="small"
            onClick={() => handleEdit(usuario)}
            sx={buttonStyles.edit}
          >
            <EditIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      );
    }

    // 🔒 PROTECCIÓN: No permitir validar/rechazar/suspender cuentas admin
    if (usuario.estado === 'pendiente' && isAdmin && !isAdminAccount) {
      buttons.push(
        <Tooltip key="validate" title="✅ Validar usuario" arrow>
          <IconButton
            size="small"
            onClick={() => handleAction(usuario, 'validate')}
            sx={buttonStyles.validate}
          >
            <ValidateIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      );
      buttons.push(
        <Tooltip key="reject" title="❌ Rechazar usuario" arrow>
          <IconButton
            size="small"
            onClick={() => handleAction(usuario, 'reject')}
            sx={buttonStyles.reject}
          >
            <RejectIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      );
    }

    if (usuario.estado === 'validado' && isAdmin && !isAdminAccount) {
      // Solo mostrar botón de reset para estudiantes con matrícula
      if (usuario.rol === 'estudiante' && usuario.matricula) {
        buttons.push(
          <Tooltip key="reset" title={`🔑 Reiniciar contraseña a: ${usuario.matricula}`} arrow>
            <IconButton
              size="small"
              onClick={() => handleAction(usuario, 'reset')}
              sx={buttonStyles.reset}
            >
              <ResetIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        );
      }
      buttons.push(
        <Tooltip key="suspend" title="⏸ Suspender usuario" arrow>
          <IconButton
            size="small"
            onClick={() => handleAction(usuario, 'suspend')}
            sx={buttonStyles.suspend}
          >
            <SuspendIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      );
    }

    if (usuario.estado === 'rechazado' && isAdmin && !isAdminAccount) {
      buttons.push(
        <Tooltip key="validate" title="🔄 Reactivar usuario" arrow>
          <IconButton
            size="small"
            onClick={() => handleAction(usuario, 'validate')}
            sx={buttonStyles.validate}
          >
            <ValidateIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
      );
    }

    if (usuario.estado === 'suspendido' && isAdmin && !isAdminAccount) {
      buttons.push(
        <Tooltip key="validate" title="?? Reactivar usuario" arrow>
          <IconButton
            size="small"
            onClick={() => handleAction(usuario, 'validate')}
            sx={buttonStyles.validate}
          >
            <ValidateIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Tooltip>
      );
    }

    if (isAdmin) {
      // 🔒 PROTECCIÓN: No permitir eliminar cuentas admin ni la propia cuenta
      const canDelete = !isAdminAccount && !isSelfAccount;
      
      buttons.push(
        <Tooltip 
          key="delete" 
          title={
            isAdminAccount 
              ? "🔒 No se puede eliminar cuenta de administrador" 
              : isSelfAccount 
                ? "🔒 No puedes eliminar tu propia cuenta"
                : "🗑️ Eliminar usuario"
          } 
          arrow
        >
          <span> {/* Envolver en span para que Tooltip funcione con botón deshabilitado */}
            <IconButton
              size="small"
              onClick={() => canDelete && handleAction(usuario, 'delete')}
              sx={{
                ...buttonStyles.delete,
                opacity: canDelete ? 1 : 0.4,
                cursor: canDelete ? 'pointer' : 'not-allowed',
                '&:hover': canDelete ? buttonStyles.delete['&:hover'] : {}
              }}
              disabled={!canDelete}
            >
              <DeleteIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </span>
        </Tooltip>
      );
    }

    return buttons;
  }, [user, buttonStyles, handleViewDetails, handleEdit, handleAction]); // 🚀 Dependencias de useCallback

  // 🚀 OPTIMIZACIÓN: useMemo para filtrar usuarios (evitar filtrado en cada render)
  const usuariosFiltrados = useMemo(() => {
    return usuarios; // La filtración ya se hace en backend con la búsqueda optimizada
  }, [usuarios]);

  if (loading) {
    return (
      <Box sx={{ p: 3, maxWidth: '1400px', mx: 'auto' }}>
        <Box
          display="flex"
          flexDirection="column"
          justifyContent="center"
          alignItems="center"
          minHeight="500px"
        >
          <CircularProgress size={60} sx={{ mb: 3 }} />
          <Typography variant="h6" color="text.secondary">
            Cargando datos de usuarios...
          </Typography>
          <Typography variant="body2" color="text.disabled" sx={{ mt: 1 }}>
            Esto puede tardar unos momentos
          </Typography>
        </Box>
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ p: 3, maxWidth: '1400px', mx: 'auto' }}>
        <Box mb={4}>
          <Typography
            variant="h4"
            gutterBottom
            sx={{
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              color: 'text.primary',
              mb: 1
            }}
          >
            Gestión de Estudiantes y Usuarios
          </Typography>
          <Typography variant="subtitle1" color="textSecondary" sx={{ mb: 3 }}>
            Gestiona usuarios del sistema de manera eficiente
          </Typography>
        </Box>

        {usingTestData && (
          <Alert severity="info" sx={{ mb: 3 }}>
            <strong>Modo de prueba:</strong> Se están mostrando datos de demostración.
            Los datos reales se cargarán cuando el servidor esté disponible.
          </Alert>
        )}

        <Grid container spacing={2} sx={{ mb: 4 }}>
          {loading ? (
            // 🔥 SKELETON para tarjetas de estadísticas
            Array.from({ length: 5 }).map((_, index) => (
              <Grid item xs={6} sm={6} md={2.4} key={`stat-skeleton-${index}`}>
                <StatCardSkeleton />
              </Grid>
            ))
          ) : (
            <>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h4" color="primary" fontWeight={700}>
                  {stats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Usuarios
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h4" color="warning.main" fontWeight={700}>
                  {stats.pendientes}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pendientes
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h4" color="success.main" fontWeight={700}>
                  {stats.validados}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Validados
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h4" color="error.main" fontWeight={700}>
                  {stats.rechazados}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Rechazados
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={6} sm={6} md={2.4}>
            <Card sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <CardContent sx={{ textAlign: 'center', py: 2 }}>
                <Typography variant="h4" color="text.secondary" fontWeight={700}>
                  {stats.suspendidos}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Suspendidos
                </Typography>
              </CardContent>
            </Card>
          </Grid>
            </>
          )}
        </Grid>

        <Card sx={{ mb: 3, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
          <CardContent>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  placeholder=" Buscar por nombre, email, matrícula, rol, grado..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  variant="outlined"
                  size="small"
                  InputProps={{
                    startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
                  }}
                />
              </Grid>
              <Grid item xs={12} md={6}>
                <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} mb={2} gap={2}>
                  <Box sx={{ bgcolor: '#f5f5f5', borderRadius: 2, p: 1, minWidth: 'fit-content' }}>
                    <Typography variant="body2" fontWeight={600} color="text.secondary">
                      Filtros:
                    </Typography>
                  </Box>
                  <Box flex={1} sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    <Button
                      variant={filtroEstado === 'todos' ? 'contained' : 'outlined'}
                      onClick={() => setFiltroEstado('todos')}
                      startIcon={<SchoolIcon />}
                      size="small"
                      sx={{
                        bgcolor: filtroEstado === 'todos' ? '#2196f3' : 'transparent',
                        color: filtroEstado === 'todos' ? 'white' : '#2196f3',
                        borderColor: '#2196f3',
                        minWidth: { xs: '100%', sm: 'auto' },
                        '&:hover': {
                          bgcolor: filtroEstado === 'todos' ? '#1976d2' : 'rgba(33, 150, 243, 0.1)'
                        }
                      }}
                    >
                      TODOS ({stats.total})
                    </Button>
                    <Button
                      variant={filtroEstado === 'pendiente' ? 'contained' : 'outlined'}
                      onClick={() => setFiltroEstado('pendiente')}
                      startIcon={<EmailIcon />}
                      size="small"
                      sx={{
                        bgcolor: filtroEstado === 'pendiente' ? '#ff9800' : 'transparent',
                        color: filtroEstado === 'pendiente' ? 'white' : '#ff9800',
                        borderColor: '#ff9800',
                        minWidth: { xs: '100%', sm: 'auto' },
                        '&:hover': {
                          bgcolor: filtroEstado === 'pendiente' ? '#f57c00' : 'rgba(255, 152, 0, 0.1)'
                        }
                      }}
                    >
                      PENDIENTES ({stats.pendientes})
                    </Button>
                    <Button
                      variant={filtroEstado === 'validado' ? 'contained' : 'outlined'}
                      onClick={() => setFiltroEstado('validado')}
                      startIcon={<ValidateIcon />}
                      size="small"
                      sx={{
                        bgcolor: filtroEstado === 'validado' ? '#4caf50' : 'transparent',
                        color: filtroEstado === 'validado' ? 'white' : '#4caf50',
                        borderColor: '#4caf50',
                        minWidth: { xs: '100%', sm: 'auto' },
                        '&:hover': {
                          bgcolor: filtroEstado === 'validado' ? '#388e3c' : 'rgba(76, 175, 80, 0.1)'
                        }
                      }}
                    >
                      VALIDADOS ({stats.validados})
                    </Button>
                    <Button
                      variant={filtroEstado === 'rechazado' ? 'contained' : 'outlined'}
                      onClick={() => setFiltroEstado('rechazado')}
                      startIcon={<RejectIcon />}
                      size="small"
                      sx={{
                        bgcolor: filtroEstado === 'rechazado' ? '#f44336' : 'transparent',
                        color: filtroEstado === 'rechazado' ? 'white' : '#f44336',
                        borderColor: '#f44336',
                        minWidth: { xs: '100%', sm: 'auto' },
                        '&:hover': {
                          bgcolor: filtroEstado === 'rechazado' ? '#d32f2f' : 'rgba(244, 67, 54, 0.1)'
                        }
                      }}
                    >
                      RECHAZADOS ({stats.rechazados})
                    </Button>
                    <Button
                      variant={filtroEstado === 'suspendido' ? 'contained' : 'outlined'}
                      onClick={() => setFiltroEstado('suspendido')}
                      startIcon={<SuspendIcon />}
                      size="small"
                      sx={{
                        bgcolor: filtroEstado === 'suspendido' ? '#9e9e9e' : 'transparent',
                        color: filtroEstado === 'suspendido' ? 'white' : '#9e9e9e',
                        borderColor: '#9e9e9e',
                        minWidth: { xs: '100%', sm: 'auto' },
                        '&:hover': {
                          bgcolor: filtroEstado === 'suspendido' ? '#757575' : 'rgba(158, 158, 158, 0.1)'
                        }
                      }}
                    >
                      SUSPENDIDOS ({stats.suspendidos})
                    </Button>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
        <TableContainer
          component={Paper}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            overflowX: 'auto',
            overflowY: 'visible',
            boxShadow: 'none'
          }}
        >
          <Table>
            <TableHead sx={{ bgcolor: 'background.default' }}>
              <TableRow>
                <TableCell> Usuario</TableCell>
                <TableCell> Contacto</TableCell>
                <TableCell> Matrícula</TableCell>
                <TableCell> Rol</TableCell>
                <TableCell> Grado/Jornada</TableCell>
                <TableCell> Estrato</TableCell>
                <TableCell> Estado</TableCell>
                <TableCell align="center" sx={{ minWidth: 280 }}> Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                // 🔥 SKELETON LOADERS mientras carga
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRowSkeleton key={`skeleton-${index}`} />
                ))
              ) : usuarios.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography variant="h6" color="text.secondary">
                      No se encontraron usuarios
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                usuarios.map((usuario) => (
                  <TableRow key={usuario.usuario_id || usuario.id} hover>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar 
                          src={usuario.foto_perfil ? getProfilePhotoUrl(usuario.foto_perfil) : undefined}
                          alt={`${usuario.nombre} ${usuario.apellidos}`}
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: 'primary.main',
                            fontWeight: 600
                          }}
                          imgProps={{
                            onError: (e) => {
                              // Si la imagen falla al cargar, ocultar el src para mostrar fallback
                              e.target.style.display = 'none';
                            }
                          }}
                        >
                          {(usuario.nombre?.[0] || 'U').toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="body1" fontWeight={600}>
                            {usuario.nombre} {usuario.apellidos}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            ID: {usuario.usuario_id || usuario.id}
                          </Typography>
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {usuario.email}
                      </Typography>
                      {usuario.telefono && (
                        <Typography variant="body2" color="text.secondary">
                          {usuario.telefono}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {usuario.matricula || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={usuario.rol || 'Sin rol'}
                        size="small"
                        variant="outlined"
                        color={usuario.rol ? 'primary' : 'default'}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {usuario.grado ? `${usuario.grado} - ${usuario.jornada || 'N/A'}` : 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {usuario.estrato || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>{getEstadoChip(usuario.estado)}</TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        {getActionButtons(usuario)}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Controles de Paginación */}
        <Box sx={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          mt: 2, 
          px: 2,
          flexWrap: 'wrap',
          gap: 2
        }}>
          <Typography variant="body2" color="text.secondary">
            Mostrando {usuarios.length > 0 ? ((currentPage - 1) * itemsPerPage) + 1 : 0} - {Math.min(currentPage * itemsPerPage, totalItems)} de {totalItems} usuarios
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            <Button
              variant="outlined"
              size="small"
              disabled={currentPage === 1}
              onClick={() => {
                const newPage = currentPage - 1;
                setCurrentPage(newPage);
                cargarDatosOptimizados();
              }}
              startIcon={<ChevronLeftIcon />}
            >
              Anterior
            </Button>
            
            <Typography variant="body2" sx={{ mx: 2 }}>
              Página {currentPage} de {totalPages}
            </Typography>
            
            <Button
              variant="outlined"
              size="small"
              disabled={currentPage === totalPages || totalPages === 0}
              onClick={() => {
                const newPage = currentPage + 1;
                setCurrentPage(newPage);
                cargarDatosOptimizados();
              }}
              endIcon={<ChevronRightIcon />}
            >
              Siguiente
            </Button>
          </Box>
        </Box>
      </Box>

      {/* 👁️ MODAL DE VISUALIZACIÓN COMPACTO */}
      <Dialog
        open={viewModalOpen}
        onClose={() => setViewModalOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            maxHeight: '85vh'
          }
        }}
      >
        <DialogTitle sx={{ 
          bgcolor: 'primary.main', 
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          py: 1.5
        }}>
          <ViewIcon fontSize="small" /> 
          <Typography variant="h6">Información Completa</Typography>
        </DialogTitle>
        <DialogContent sx={{ pt: 2, pb: 1 }}>
          {selectedUser && (
            <Box>
              {/* SECCIÓN SUPERIOR COMPACTA: FOTO, INFO BÁSICA Y QR */}
              <Grid container spacing={2} sx={{ mb: 2 }}>
                {/* COLUMNA IZQUIERDA: FOTO + INFO BÁSICA */}
                <Grid item xs={12} sm={8}>
                  <Box sx={{ 
                    display: 'flex', 
                    gap: 2,
                    alignItems: 'center',
                    bgcolor: 'background.default',
                    p: 2,
                    borderRadius: 2
                  }}>
                    {/* FOTO DE PERFIL */}
                    <Avatar
                      src={getProfilePhotoUrl(selectedUser.foto_perfil)}
                      sx={{ 
                        width: 80, 
                        height: 80,
                        border: '3px solid',
                        borderColor: 'primary.main'
                      }}
                    >
                      {!selectedUser.foto_perfil && (
                        <Typography variant="h3" sx={{ fontSize: 35 }}>
                          {(selectedUser.nombre?.[0] || 'U').toUpperCase()}
                        </Typography>
                      )}
                    </Avatar>
                    
                    {/* INFO NOMBRE Y ROL */}
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.2 }}>
                        {selectedUser.nombre} {selectedUser.apellidos}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, mt: 0.5, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip 
                          label={selectedUser.rol || 'Sin rol'} 
                          color="primary" 
                          size="small"
                        />
                        {getEstadoChip(selectedUser.estado)}
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        ID: {selectedUser.usuario_id || selectedUser.id}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                {/* COLUMNA DERECHA: CÓDIGO QR - SIEMPRE VISIBLE */}
                <Grid item xs={12} sm={4}>
                  <Box sx={{ 
                    textAlign: 'center',
                    bgcolor: 'white',
                    p: 1.5,
                    borderRadius: 2,
                    border: '2px solid',
                    borderColor: 'divider',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center'
                  }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      Código QR
                    </Typography>
                    {selectedUser.qr_code ? (
                      <Box
                        component="img"
                        src={`data:image/png;base64,${selectedUser.qr_code}`}
                        alt="QR Code"
                        sx={{ 
                          width: '100%',
                          maxWidth: 120,
                          height: 'auto',
                          mx: 'auto',
                          mt: 0.5
                        }}
                      />
                    ) : (
                      <Box sx={{
                        width: 120,
                        height: 120,
                        mx: 'auto',
                        mt: 0.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: 'background.default',
                        borderRadius: 1,
                        border: '2px dashed',
                        borderColor: 'divider'
                      }}>
                        <Typography variant="caption" color="text.secondary" textAlign="center" sx={{ px: 1 }}>
                          QR no disponible
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Grid>
              </Grid>

              {/* INFORMACIÓN PERSONAL - COMPACTA */}              {/* INFORMACIÓN PERSONAL - COMPACTA */}
              <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ color: 'primary.main', mb: 1 }}>
                📋 Información Personal
              </Typography>
              <Grid container spacing={1} sx={{ mb: 2 }}>
                <Grid item xs={6}>
                  <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Email</Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem', wordBreak: 'break-word' }}>
                      {selectedUser.email || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Teléfono</Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                      {selectedUser.telefono || 'N/A'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              {/* INFORMACIÓN ACADÉMICA (solo para estudiantes) - COMPACTA */}
              {selectedUser.rol === 'estudiante' && (
                <>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ color: 'primary.main', mb: 1 }}>
                    🎓 Información Académica
                  </Typography>
                  <Grid container spacing={1} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Matrícula</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.matricula || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Grado</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.grado || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Jornada</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.jornada || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Estrato</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.estrato || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </>
              )}

              {/* FECHA DE REGISTRO - COMPACTA */}
              <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ color: 'primary.main', mb: 1 }}>
                ℹ️ Información Adicional
              </Typography>
              <Grid container spacing={1} sx={{ mb: 2 }}>
                <Grid item xs={12}>
                  <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Fecha de Registro</Typography>
                    <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                      {selectedUser.fecha_registro ? new Date(selectedUser.fecha_registro).toLocaleDateString('es-ES', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'N/A'}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>

              {/* INFORMACIÓN DEL ACUDIENTE (si existe) - COMPACTA */}
              {selectedUser.acudiente_nombre && (
                <>
                  <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ color: 'primary.main', mb: 1 }}>
                    👨‍👩‍👧‍👦 Información del Acudiente
                  </Typography>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Nombre Completo</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.acudiente_nombre || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={6}>
                      <Box sx={{ p: 1, bgcolor: 'background.default', borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.7rem' }}>Teléfono</Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ fontSize: '0.85rem' }}>
                          {selectedUser.acudiente_telefono || 'N/A'}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 1.5, pt: 0 }}>
          <Button 
            onClick={() => setViewModalOpen(false)}
            variant="contained"
            size="small"
          >
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle> Editar Usuario</DialogTitle>
        <DialogContent>
          <Grid container spacing={2} sx={{ mt: 1 }}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Nombre"
                value={editData.nombre}
                onChange={(e) => setEditData({ ...editData, nombre: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Apellidos"
                value={editData.apellidos}
                onChange={(e) => setEditData({ ...editData, apellidos: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email"
                value={editData.email}
                onChange={(e) => setEditData({ ...editData, email: e.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Teléfono"
                value={editData.telefono}
                onChange={(e) => setEditData({ ...editData, telefono: e.target.value })}
              />
            </Grid>
            {selectedUser?.rol === 'estudiante' && (
              <>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth>
                    <InputLabel>Grado</InputLabel>
                    <Select
                      value={editData.grado}
                      label="Grado"
                      onChange={(e) => setEditData({ ...editData, grado: e.target.value })}
                    >
                      {GRADOS.map((grado) => (
                        <MenuItem key={grado} value={grado}>{grado}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth>
                    <InputLabel>Jornada</InputLabel>
                    <Select
                      value={editData.jornada}
                      label="Jornada"
                      onChange={(e) => setEditData({ ...editData, jornada: e.target.value })}
                    >
                      <MenuItem value="mañana">Mañana</MenuItem>
                      <MenuItem value="tarde">Tarde</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth>
                    <InputLabel>Estrato</InputLabel>
                    <Select
                      value={editData.estrato}
                      label="Estrato"
                      onChange={(e) => setEditData({ ...editData, estrato: e.target.value })}
                    >
                      <MenuItem value="1">1</MenuItem>
                      <MenuItem value="2">2</MenuItem>
                      <MenuItem value="3">3</MenuItem>
                      <MenuItem value="4">4</MenuItem>
                      <MenuItem value="5">5</MenuItem>
                      <MenuItem value="6">6</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </>
            )}
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditModalOpen(false)}>Cancelar</Button>
          <Button onClick={guardarEdicion} variant="contained">Guardar</Button>
        </DialogActions>
      </Dialog>

      {/* 🔒 DIÁLOGO DE CONFIRMACIÓN DE ELIMINACIÓN */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 2,
            border: '2px solid',
            borderColor: 'error.main'
          }
        }}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1,
          color: 'error.main',
          fontWeight: 700
        }}>
          <DeleteIcon /> 
          ¿Confirmar eliminación?
        </DialogTitle>
        <DialogContent>
          {userToDelete && (
            <Box sx={{ py: 2 }}>
              <Alert severity="warning" sx={{ mb: 2 }}>
                <strong>¡Atención!</strong> Esta acción no se puede deshacer.
              </Alert>
              
              <Typography variant="body1" gutterBottom>
                Estás a punto de eliminar al siguiente usuario:
              </Typography>
              
              <Box sx={{ 
                mt: 2, 
                p: 2, 
                bgcolor: 'background.default', 
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider'
              }}>
                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar 
                        src={getProfilePhotoUrl(userToDelete.foto_perfil)}
                        sx={{ width: 56, height: 56 }}
                      >
                        {!userToDelete.foto_perfil && (userToDelete.nombre?.[0] || 'U').toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="h6" fontWeight={600}>
                          {userToDelete.nombre} {userToDelete.apellidos}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {userToDelete.email}
                        </Typography>
                      </Box>
                    </Box>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="caption" color="text.secondary">Rol:</Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {userToDelete.rol || 'N/A'}
                    </Typography>
                  </Grid>
                  {userToDelete.matricula && (
                    <Grid item xs={6}>
                      <Typography variant="caption" color="text.secondary">Matrícula:</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {userToDelete.matricula}
                      </Typography>
                    </Grid>
                  )}
                  {userToDelete.grado && (
                    <Grid item xs={12}>
                      <Typography variant="caption" color="text.secondary">Grado/Jornada:</Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {userToDelete.grado} - {userToDelete.jornada || 'N/A'}
                      </Typography>
                    </Grid>
                  )}
                </Grid>
              </Box>

              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Se eliminarán todos los datos asociados a este usuario.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button 
            onClick={() => {
              setDeleteConfirmOpen(false);
              setUserToDelete(null);
            }}
            variant="outlined"
          >
            Cancelar
          </Button>
          <Button 
            onClick={confirmarEliminacion}
            variant="contained"
            color="error"
            startIcon={<DeleteIcon />}
            sx={{ fontWeight: 600 }}
          >
            Sí, eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default GestionUnificada;
