import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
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
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Skeleton,
  TablePagination
} from '@mui/material';
import {
  Download,
  Visibility,
  Delete,
  Refresh,
  Person,
  Schedule
} from '@mui/icons-material';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';
import MainCard from '../../components/Card/MainCard';
import ApiService from '../../services/ApiService';
import useRoleBasedApi from '../../hooks/useRoleBasedApi';
import { useAuth } from '../../hooks/useAuth';

const GestionAlfabetizadoresUnificada = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError, showInfo } = useNotification();
  const { endpoints, permissions } = useRoleBasedApi();
  const { user, token } = useAuth();
  
  const [alfabetizadores, setAlfabetizadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Estados para diálogos
  const [sesionesDialogOpen, setSesionesDialogOpen] = useState(false);
  const [sesionesData, setSesionesData] = useState([]);
  const [selectedAlfabetizador, setSelectedAlfabetizador] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Estados para filtros
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [filtroNombre, setFiltroNombre] = useState('');
  const [filtroNombreDebounced, setFiltroNombreDebounced] = useState('');
  
  // Estados para paginación
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // ✅ Debounce para búsqueda (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltroNombreDebounced(filtroNombre);
    }, 300);

    return () => clearTimeout(timer);
  }, [filtroNombre]);

  const cargarAlfabetizadores = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      const endpoint = endpoints.alphabetizers?.list || '/alfabetizadores';
      const response = await ApiService.get(endpoint);
      
      if (response.data?.alfabetizadores) {
        setAlfabetizadores(response.data.alfabetizadores);
      } else if (Array.isArray(response.data)) {
        setAlfabetizadores(response.data);
      } else {
        setAlfabetizadores([]);
      }
      
    } catch (error) {
      console.error('❌ Error cargando alfabetizadores:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Error desconocido';
      setError('Error al cargar alfabetizadores: ' + errorMessage);
      showError('Error al cargar alfabetizadores. Verifique la conexión con el servidor.');
    } finally {
      setLoading(false);
    }
  }, [endpoints, showError]);

  useEffect(() => {
    if (user && token && endpoints.alphabetizers?.list) {
      cargarAlfabetizadores();
    }
  }, [user, token, endpoints, cargarAlfabetizadores]);

  const verSesiones = useCallback(async (alfabetizador) => {
    try {
      const endpoint = endpoints.alphabetizers?.sessions 
        ? endpoints.alphabetizers.sessions(alfabetizador.usuario_id)
        : `/alfabetizadores/${alfabetizador.usuario_id}/sesiones`;
      
      const response = await ApiService.get(endpoint);
      
      const sesiones = response.data?.data?.sesiones || response.data?.sesiones || [];
      setSesionesData(sesiones);
      setSelectedAlfabetizador(alfabetizador);
      setSesionesDialogOpen(true);
      
      if (sesiones.length === 0) {
        showInfo('Este alfabetizador no tiene sesiones registradas');
      }
    } catch (error) {
      console.error('❌ Error cargando sesiones:', error);
      showError('Error al cargar sesiones: ' + (error.response?.data?.message || error.message));
    }
  }, [endpoints, showInfo, showError]);

  const exportarCSV = useCallback(async (alfabetizador) => {
    try {
      if (!token || !user) {
        showError('Por favor, inicia sesión nuevamente');
        return;
      }
      
      const endpoint = endpoints.alphabetizers?.export 
        ? endpoints.alphabetizers.export(alfabetizador.usuario_id)
        : `/alfabetizadores/${alfabetizador.usuario_id}/export`;
      
      const api = await ApiService.ensureInitialized();
      
      const response = await api.get(endpoint, {
        responseType: 'blob'
      });
      
      // Crear y descargar el archivo
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `alfabetizador_${alfabetizador.nombre_display}_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      showSuccess('Archivo CSV descargado exitosamente');
      
    } catch (error) {
      console.error('❌ Error exportando datos:', error);
      if (error.response?.status === 401) {
        showError('Error de autenticación. Por favor, inicia sesión nuevamente.');
      } else if (error.response?.status === 404) {
        showError('Alfabetizador no encontrado');
      } else {
        showError(`Error al exportar datos: ${error.message}`);
      }
    }
  }, [token, user, endpoints, showSuccess, showError]);

  const eliminarAlfabetizador = useCallback(async () => {
    if (!selectedAlfabetizador) {
      showError('No hay alfabetizador seleccionado');
      return;
    }

    // ✅ Protección contra eliminación de admin
    if (selectedAlfabetizador.rol === 'admin') {
      showError('No se puede eliminar un usuario administrador');
      return;
    }
    
    try {
      const endpoint = endpoints.alphabetizers?.delete 
        ? endpoints.alphabetizers.delete(selectedAlfabetizador.usuario_id)
        : `/alfabetizadores/${selectedAlfabetizador.usuario_id}`;
      
      await ApiService.delete(endpoint);
      
      showSuccess(`Alfabetizador ${selectedAlfabetizador.nombre_display} eliminado exitosamente`);
      setDeleteDialogOpen(false);
      setSelectedAlfabetizador(null);
      
      // Recargar la lista
      await cargarAlfabetizadores();
    } catch (error) {
      console.error('❌ Error eliminando alfabetizador:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Error desconocido';
      showError('Error al eliminar alfabetizador: ' + errorMessage);
    }
  }, [selectedAlfabetizador, endpoints, showSuccess, showError, cargarAlfabetizadores]);

  // ✅ Filtrar alfabetizadores con useMemo (optimización de rendimiento)
  const alfabetizadoresFiltrados = useMemo(() => {
    if (!Array.isArray(alfabetizadores)) return [];
    
    return alfabetizadores.filter(alfa => {
      const cumpleFiltroEstado = filtroEstado === 'todos' || alfa.estado === filtroEstado;
      const nombreDisplay = alfa.nombre_display || alfa.email?.split('@')[0] || '';
      const email = alfa.email || '';
      const cumpleFiltroNombre = nombreDisplay.toLowerCase().includes(filtroNombreDebounced.toLowerCase()) ||
                                email.toLowerCase().includes(filtroNombreDebounced.toLowerCase());
      return cumpleFiltroEstado && cumpleFiltroNombre;
    });
  }, [alfabetizadores, filtroEstado, filtroNombreDebounced]);

  // ✅ Estadísticas calculadas con useMemo
  const estadisticas = useMemo(() => {
    if (!Array.isArray(alfabetizadores)) {
      return {
        total: 0,
        activos: 0,
        horasTotales: 0,
        sesionesTotales: 0
      };
    }

    return {
      total: alfabetizadores.length,
      activos: alfabetizadores.filter(a => a.estado_sesion === 'ACTIVO').length,
      horasTotales: alfabetizadores.reduce((sum, a) => sum + (a.total_horas_trabajadas || 0), 0),
      sesionesTotales: alfabetizadores.reduce((sum, a) => sum + (a.total_sesiones || 0), 0)
    };
  }, [alfabetizadores]);

  // ✅ Paginación de resultados
  const alfabetizadoresPaginados = useMemo(() => {
    return alfabetizadoresFiltrados.slice(
      page * rowsPerPage,
      page * rowsPerPage + rowsPerPage
    );
  }, [alfabetizadoresFiltrados, page, rowsPerPage]);

  const handleChangePage = useCallback((event, newPage) => {
    setPage(newPage);
  }, []);

  const handleChangeRowsPerPage = useCallback((event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  }, []);

  const formatearHoras = useCallback((horas) => {
    if (horas === 0) return '0h';
    return `${horas.toFixed(1)}h`;
  }, []);

  const getChipEstado = useCallback((estado) => {
    const colores = {
      'validado': 'success',
      'pendiente': 'warning',
      'suspendido': 'error',
      'rechazado': 'error'
    };
    return <Chip label={estado.toUpperCase()} color={colores[estado] || 'default'} size="small" />;
  }, []);

  const getChipEstadoSesion = useCallback((estado) => {
    return (
      <Chip 
        label={estado} 
        color={estado === 'ACTIVO' ? 'success' : 'default'} 
        size="small"
        icon={estado === 'ACTIVO' ? <Schedule /> : undefined}
      />
    );
  }, []);

  // ✅ Función para formatear fecha y hora de manera consistente
  const formatearFechaHora = useCallback((fechaHoraStr) => {
    if (!fechaHoraStr) return 'N/A';
    
    const fecha = new Date(fechaHoraStr);
    
    // Formatear fecha: DD/MM/YYYY
    const dia = String(fecha.getDate()).padStart(2, '0');
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const año = fecha.getFullYear();
    
    // Formatear hora: HH:MM AM/PM
    let horas = fecha.getHours();
    const minutos = String(fecha.getMinutes()).padStart(2, '0');
    const ampm = horas >= 12 ? 'PM' : 'AM';
    
    horas = horas % 12;
    horas = horas ? horas : 12; // La hora '0' debe ser '12'
    const horasStr = String(horas).padStart(2, '0');
    
    return `${dia}/${mes}/${año} - ${horasStr}:${minutos} ${ampm}`;
  }, []);

  // ✅ Skeleton Loader Component
  const SkeletonRow = () => (
    <TableRow>
      {[...Array(8)].map((_, index) => (
        <TableCell key={index}>
          <Skeleton variant="text" height={30} />
        </TableCell>
      ))}
    </TableRow>
  );

  // ✅ Loading mejorado con Skeleton loaders
  if (loading) {
    return (
      <Box>
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
          <Person sx={{ mr: 2 }} />
          Gestión de Alfabetizadores
        </Typography>

        {/* Skeleton para estadísticas */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {[...Array(4)].map((_, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 2 }}>
                  <Skeleton variant="text" height={50} width="60%" sx={{ mx: 'auto' }} />
                  <Skeleton variant="text" height={20} width="80%" sx={{ mx: 'auto' }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Skeleton para filtros */}
        <MainCard sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <Skeleton variant="rectangular" height={40} width={250} />
            <Skeleton variant="rectangular" height={40} width={150} />
            <Skeleton variant="rectangular" height={40} width={120} />
          </Box>
        </MainCard>

        {/* Skeleton para tabla */}
        <MainCard>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Alfabetizador</TableCell>
                  <TableCell>Estado Usuario</TableCell>
                  <TableCell>Estado Sesión</TableCell>
                  <TableCell align="center">Total Sesiones</TableCell>
                  <TableCell align="center">Horas Trabajadas</TableCell>
                  <TableCell>Última Sesión</TableCell>
                  <TableCell>Fecha Registro</TableCell>
                  <TableCell align="center">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {[...Array(5)].map((_, index) => (
                  <SkeletonRow key={index} />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </MainCard>
      </Box>
    );
  }

  // Verificar que los endpoints estén configurados
  if (!endpoints.alphabetizers?.list) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>Configurando sistema...</Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
        <Person sx={{ mr: 2 }} />
        Gestión de Alfabetizadores
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Lista unificada de alfabetizadores con información de sesiones de trabajo y opciones de gestión
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Estadísticas rápidas */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" color="primary.main">
                {estadisticas.total}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Alfabetizadores
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" color="success.main">
                {estadisticas.activos}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Activos Ahora
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" color="info.main">
                {formatearHoras(estadisticas.horasTotales)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Horas Totales
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" color="warning.main">
                {estadisticas.sesionesTotales}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sesiones Totales
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filtros y controles */}
      <MainCard sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            label="Buscar por nombre o email"
            variant="outlined"
            size="small"
            value={filtroNombre}
            onChange={(e) => setFiltroNombre(e.target.value)}
            sx={{ minWidth: 250 }}
          />
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Estado</InputLabel>
            <Select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              label="Estado"
            >
              <MenuItem value="todos">Todos</MenuItem>
              <MenuItem value="validado">Validados</MenuItem>
              <MenuItem value="pendiente">Pendientes</MenuItem>
              <MenuItem value="suspendido">Suspendidos</MenuItem>
            </Select>
          </FormControl>

          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={cargarAlfabetizadores}
          >
            Actualizar
          </Button>
        </Box>
      </MainCard>

      {/* Tabla principal */}
      <MainCard>
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Alfabetizador</TableCell>
                <TableCell>Estado Usuario</TableCell>
                <TableCell>Estado Sesión</TableCell>
                <TableCell align="center">Total Sesiones</TableCell>
                <TableCell align="center">Horas Trabajadas</TableCell>
                <TableCell>Última Sesión</TableCell>
                <TableCell>Fecha Registro</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {alfabetizadoresPaginados.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography variant="body2" color="text.secondary">
                      No hay alfabetizadores que coincidan con los filtros
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                alfabetizadoresPaginados.map((alfabetizador) => (
                  <TableRow key={alfabetizador.usuario_id}>
                    <TableCell>
                      <Box>
                        <Typography variant="body1" fontWeight="bold">
                          {alfabetizador.nombre_display}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {alfabetizador.email}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      {getChipEstado(alfabetizador.estado)}
                    </TableCell>
                    <TableCell>
                      {getChipEstadoSesion(alfabetizador.estado_sesion)}
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body1" fontWeight="bold">
                        {alfabetizador.total_sesiones}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body1" fontWeight="bold">
                        {formatearHoras(alfabetizador.total_horas_trabajadas)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {alfabetizador.ultima_sesion === 'Nunca' ? 
                          'Nunca' : 
                          formatearFechaHora(alfabetizador.ultima_sesion)
                        }
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatearFechaHora(alfabetizador.fecha_registro)}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Tooltip title="Ver sesiones detalladas">
                          <IconButton
                            color="primary"
                            onClick={() => verSesiones(alfabetizador)}
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                        
                        <Tooltip title="Descargar CSV">
                          <IconButton
                            color="success"
                            onClick={() => exportarCSV(alfabetizador)}
                          >
                            <Download />
                          </IconButton>
                        </Tooltip>
                        
                        {/* ✅ Protección contra eliminación de admin */}
                        {permissions.canDelete && (
                          <Tooltip title={alfabetizador.rol === 'admin' ? 'No se puede eliminar un administrador' : 'Eliminar alfabetizador'}>
                            <span>
                              <IconButton
                                color="error"
                                disabled={alfabetizador.rol === 'admin'}
                                onClick={() => {
                                  setSelectedAlfabetizador(alfabetizador);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Delete />
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* ✅ Paginación */}
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={alfabetizadoresFiltrados.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Filas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      {/* Diálogo de sesiones detalladas */}
      <Dialog 
        open={sesionesDialogOpen} 
        onClose={() => setSesionesDialogOpen(false)}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>
          Sesiones de Trabajo - {selectedAlfabetizador?.nombre_display}
        </DialogTitle>
        <DialogContent>
          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Fecha y Hora de Inicio</TableCell>
                  <TableCell>Fecha y Hora de Fin</TableCell>
                  <TableCell>Duración</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell>Estudiantes Atendidos</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {sesionesData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      No hay sesiones registradas
                    </TableCell>
                  </TableRow>
                ) : (
                  sesionesData.map((sesion, index) => (
                    <TableRow key={index}>
                      <TableCell>{new Date(sesion.fecha).toLocaleDateString('es-ES')}</TableCell>
                      <TableCell>{formatearFechaHora(sesion.hora_inicio)}</TableCell>
                      <TableCell>{sesion.hora_fin ? formatearFechaHora(sesion.hora_fin) : 'En curso'}</TableCell>
                      <TableCell>
                        {sesion.duracion_minutos ? 
                          `${Math.floor(sesion.duracion_minutos / 60)}h ${sesion.duracion_minutos % 60}m` : 
                          'En curso'
                        }
                      </TableCell>
                      <TableCell>{getChipEstadoSesion(sesion.estado)}</TableCell>
                      <TableCell align="center">{sesion.estudiantes_atendidos}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSesionesDialogOpen(false)}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Diálogo de confirmación de eliminación */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Estás seguro de que deseas eliminar completamente al alfabetizador{' '}
            <strong>{selectedAlfabetizador?.nombre_display}</strong>?
          </Typography>
          <Typography variant="body2" color="error" sx={{ mt: 2 }}>
            Esta acción eliminará también todas sus sesiones de trabajo y no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={eliminarAlfabetizador} color="error" variant="contained">
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default GestionAlfabetizadoresUnificada;
