import { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Card,
  CardContent,
  Grid,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  IconButton,
  Chip,
  Avatar,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip
} from '@mui/material';
import {
  PersonAdd as PersonAddIcon,
  Group as GroupIcon,
  Today as TodayIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Person as PersonIcon,
  School as SchoolIcon,
  AccessTime as AccessTimeIcon
} from '@mui/icons-material';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';
import { useAuth } from '../../hooks/useAuth';
import ApiService from '../../services/ApiService';
import GRADOS from '../../config/grados';

const RegistroSuplentes = () => {
  const { user } = useAuth();
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError, showWarning } = useNotification();
  
  // Estados principales
  const [suplentes, setSuplentes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  
  // Estados del formulario
  const [formData, setFormData] = useState({
    nombres: '',
    apellidos: '',
    grado: '',
    jornada: ''
  });
  
  // Estados de diálogos
  const [editDialog, setEditDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [selectedSuplente, setSelectedSuplente] = useState(null);
  
  // Estados de estadísticas
  const [stats, setStats] = useState({
    totalSuplentes: 0,
    suplentesHoy: 0,
    asistenciasHoy: 0
  });

  // Estado para tracking de asistencias de hoy
  const [suplenteConAsistenciaHoy, setSuplenteConAsistenciaHoy] = useState(new Set());

  // Opciones de jornada
  const jornadas = [
    { value: 'mañana', label: 'Mañana' },
    { value: 'tarde', label: 'Tarde' }
  ];

  // Cargar datos
  useEffect(() => {
    cargarSuplentes();
    cargarEstadisticas();
  }, []);

  const cargarSuplentes = async () => {
    try {
      setLoading(true);
      const response = await ApiService.get('/students/suplentes');
      
      console.log('Respuesta suplentes:', response); // Debug
      
      // El backend devuelve { status: 'SUCCESS', data: [...] }
      // Entonces necesitamos response.data.data
      let dataSuplentes = [];
      
      if (response.status === 'SUCCESS') {
        dataSuplentes = Array.isArray(response.data) ? response.data : [];
      } else if (Array.isArray(response.data)) {
        dataSuplentes = response.data;
      }
      
      console.log('Suplentes cargados:', dataSuplentes.length); // Debug
      setSuplentes(dataSuplentes);
      
      // Procesar información de asistencias de hoy
      const suplenteConAsistenciaSet = new Set();
      dataSuplentes.forEach(suplente => {
        if (suplente.asistencia_registrada_hoy === 1) {
          suplenteConAsistenciaSet.add(suplente.id);
        }
      });
      setSuplenteConAsistenciaHoy(suplenteConAsistenciaSet);
      
    } catch (error) {
      console.error('Error cargando suplentes:', error);
      showError('Error al cargar la lista de suplentes');
      setSuplentes([]);
    } finally {
      setLoading(false);
    }
  };

  const cargarEstadisticas = async () => {
    try {
      // Cargar suplentes
      const suplenteResp = await ApiService.get('/students/suplentes');
      
      const today = new Date().toISOString().split('T')[0];
      const suplentesData = Array.isArray(suplenteResp.data?.data) ? suplenteResp.data.data : [];
      
      const suplentesHoy = suplentesData.filter(s => {
        if (!s.fecha_registro) return false;
        return new Date(s.fecha_registro).toISOString().split('T')[0] === today;
      });

      // Procesar información de asistencia que viene del backend
      const idsConAsistencia = suplentesData
        .filter(s => s.asistencia_registrada_hoy === 1)
        .map(s => s.id);
      
      const asistenciasHoy = idsConAsistencia.length;

      setStats({
        totalSuplentes: suplentesData.length,
        suplentesHoy: suplentesHoy.length,
        asistenciasHoy: asistenciasHoy
      });
      
      // Guardar IDs de suplentes que ya tienen asistencia hoy
      setSuplenteConAsistenciaHoy(new Set(idsConAsistencia));
      
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
      // Valores por defecto en caso de error
      setStats({
        totalSuplentes: 0,
        suplentesHoy: 0,
        asistenciasHoy: 0
      });
      setSuplenteConAsistenciaHoy(new Set());
    }
  };

  // Función para verificar si un suplente ya registró asistencia hoy
  const yaRegistroAsistenciaHoy = (suplenteId) => {
    return suplenteConAsistenciaHoy.has(suplenteId);
  };

  // Filtrar suplentes - con verificación de seguridad
  const suplentesFiltered = (Array.isArray(suplentes) ? suplentes : []).filter(suplente =>
    `${suplente.nombres || ''} ${suplente.apellidos || ''} ${suplente.grado || ''} ${suplente.jornada || ''}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  // Paginación
  const paginatedSuplentes = suplentesFiltered.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // Manejar cambios del formulario
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Registrar nuevo suplente
  const handleRegistrarSuplente = async () => {
    if (!formData.nombres || !formData.apellidos || !formData.grado || !formData.jornada) {
      showError('Por favor complete todos los campos');
      return;
    }

    try {
      setLoading(true);
      await ApiService.post('/students/suplentes', formData);
      
      showSuccess('Suplente registrado exitosamente');
      setFormData({ nombres: '', apellidos: '', grado: '', jornada: '' });
      cargarSuplentes();
      cargarEstadisticas();
    } catch (error) {
      console.error('Error registrando suplente:', error);
      
      // Mostrar mensaje específico del backend si está disponible
      const errorMessage = error.response?.data?.message || 'Error al registrar el suplente';
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Registrar asistencia
  const handleRegistrarAsistencia = async (suplenteId, nombreCompleto) => {
    try {
      await ApiService.post('/students/suplentes/attendance', {
        suplente_id: suplenteId
      });
      
      // Actualizar estado local inmediatamente
      setSuplenteConAsistenciaHoy(prev => new Set([...prev, suplenteId]));
      
      showSuccess(`Asistencia registrada para ${nombreCompleto}`);
      cargarSuplentes(); // Recargar la lista
      cargarEstadisticas();
    } catch (error) {
      console.error('Error registrando asistencia:', error);
      
      // Mostrar mensaje específico del backend
      if (error.response?.status === 400) {
        const message = error.response?.data?.message || 'Este suplente ya tiene asistencia registrada hoy';
        showWarning(message);
        // Actualizar el estado local para reflejar que ya tiene asistencia
        setSuplenteConAsistenciaHoy(prev => new Set([...prev, suplenteId]));
      } else {
        const errorMessage = error.response?.data?.message || 'Error al registrar la asistencia';
        showError(errorMessage);
      }
    }
  };

  // Editar suplente
  const handleEditarSuplente = async () => {
    try {
      await ApiService.put(`/students/suplentes/${selectedSuplente.id}`, formData);
      showSuccess('Suplente actualizado exitosamente');
      setEditDialog(false);
      setSelectedSuplente(null);
      setFormData({ nombres: '', apellidos: '', grado: '', jornada: '' });
      cargarSuplentes();
    } catch (error) {
      console.error('Error editando suplente:', error);
      
      // Mostrar mensaje específico del backend si está disponible
      const errorMessage = error.response?.data?.message || 'Error al editar el suplente';
      showError(errorMessage);
    }
  };

  // Eliminar suplente
  const handleEliminarSuplente = async () => {
    try {
      await ApiService.delete(`/students/suplentes/${selectedSuplente.id}`);
      showSuccess('Suplente eliminado exitosamente');
      setDeleteDialog(false);
      setSelectedSuplente(null);
      
      // Actualizar la lista inmediatamente removiendo el elemento
      setSuplentes(prevSuplentes => 
        prevSuplentes.filter(s => s.id !== selectedSuplente.id)
      );
      
      // Recargar datos del servidor
      cargarSuplentes();
      cargarEstadisticas();
    } catch (error) {
      console.error('Error eliminando suplente:', error);
      
      // Mostrar mensaje específico del backend
      const errorMessage = error.response?.data?.message || 'Error al eliminar el suplente';
      showError(errorMessage);
    }
  };

  const openEditDialog = (suplente) => {
    setSelectedSuplente(suplente);
    setFormData({
      nombres: suplente.nombres,
      apellidos: suplente.apellidos,
      grado: suplente.grado,
      jornada: suplente.jornada
    });
    setEditDialog(true);
  };

  const openDeleteDialog = (suplente) => {
    setSelectedSuplente(suplente);
    setDeleteDialog(true);
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Título principal */}
      <Typography variant="h4" gutterBottom>
        Registro de Suplentes
      </Typography>
      <Typography variant="body1" color="textSecondary" gutterBottom>
        Gestión y control de estudiantes suplentes en el comedor escolar
      </Typography>

      {/* Mensaje de carga inicial */}
      {loading && suplentes.length === 0 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 4 }}>
          <Typography variant="h6" sx={{ mr: 2 }}>
            Cargando datos...
          </Typography>
        </Box>
      )}

      {/* Tarjetas de estadísticas */}
      <Grid container spacing={3} sx={{ mb: 4, mt: 2 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '140px' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Total Suplentes
                  </Typography>
                  <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                    {stats.totalSuplentes}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
                  <GroupIcon sx={{ fontSize: 30 }} />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ height: '140px' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Suplentes Hoy
                  </Typography>
                  <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                    {stats.suplentesHoy}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main', width: 56, height: 56 }}>
                  <TodayIcon sx={{ fontSize: 30 }} />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ height: '140px' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="textSecondary" gutterBottom variant="h6">
                    Asistencias Hoy
                  </Typography>
                  <Typography variant="h3" component="div" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                    {stats.asistenciasHoy}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main', width: 56, height: 56 }}>
                  <CheckCircleIcon sx={{ fontSize: 30 }} />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Formulario de registro */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
          <PersonAddIcon sx={{ mr: 2, color: 'primary.main' }} />
          Registrar Nuevo Suplente
        </Typography>
        
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Nombres"
              value={formData.nombres}
              onChange={(e) => handleInputChange('nombres', e.target.value)}
              variant="outlined"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              label="Apellidos"
              value={formData.apellidos}
              onChange={(e) => handleInputChange('apellidos', e.target.value)}
              variant="outlined"
            />
          </Grid>
          
          <Grid item xs={12} md={6}>
            <FormControl fullWidth variant="outlined">
              <InputLabel>Grado</InputLabel>
              <Select
                value={formData.grado}
                onChange={(e) => handleInputChange('grado', e.target.value)}
                label="Grado"
              >
                {GRADOS.map((grado) => (
                  <MenuItem key={grado} value={grado}>
                    {grado}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <FormControl fullWidth variant="outlined">
              <InputLabel>Jornada</InputLabel>
              <Select
                value={formData.jornada}
                onChange={(e) => handleInputChange('jornada', e.target.value)}
                label="Jornada"
              >
                {jornadas.map((jornada) => (
                  <MenuItem key={jornada.value} value={jornada.value}>
                    {jornada.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12}>
            <Button
              variant="contained"
              startIcon={<PersonAddIcon />}
              onClick={handleRegistrarSuplente}
              disabled={loading}
              size="large"
              sx={{ mt: 2 }}
            >
              {loading ? 'Registrando...' : 'Registrar Suplente'}
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Tabla de suplentes */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center' }}>
            <GroupIcon sx={{ mr: 2, color: 'primary.main' }} />
            Lista de Suplentes ({suplentesFiltered.length})
          </Typography>
          
          <TextField
            placeholder="Buscar suplentes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ width: 300 }}
          />
        </Box>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.100' }}>
                <TableCell sx={{ fontWeight: 'bold' }}>Suplente</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Grado</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Jornada</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Fecha Registro</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Asistencias</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paginatedSuplentes.map((suplente) => (
                <TableRow key={suplente.id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                          {suplente.nombres} {suplente.apellidos}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          ID: {suplente.id}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  
                  <TableCell>
                    <Chip 
                      label={suplente.grado} 
                      variant="outlined" 
                      icon={<SchoolIcon />}
                      size="small"
                    />
                  </TableCell>
                  
                  <TableCell>
                    <Chip 
                      label={suplente.jornada} 
                      color={suplente.jornada === 'mañana' ? 'primary' : 'secondary'}
                      size="small"
                    />
                  </TableCell>
                  
                  <TableCell>
                    <Typography variant="body2">
                      {new Date(suplente.fecha_registro).toLocaleDateString()}
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      {new Date(suplente.fecha_registro).toLocaleTimeString()}
                    </Typography>
                  </TableCell>
                  
                  <TableCell>
                    <Chip 
                      label={suplente.total_asistencias || 0}
                      color="success"
                      size="small"
                      icon={<AccessTimeIcon />}
                    />
                  </TableCell>
                  
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title={
                        yaRegistroAsistenciaHoy(suplente.id) 
                          ? "Asistencia ya registrada hoy" 
                          : "Registrar Asistencia"
                      }>
                        <span>
                          <IconButton
                            size="small"
                            color={yaRegistroAsistenciaHoy(suplente.id) ? "default" : "success"}
                            onClick={() => handleRegistrarAsistencia(
                              suplente.id, 
                              `${suplente.nombres} ${suplente.apellidos}`
                            )}
                            disabled={yaRegistroAsistenciaHoy(suplente.id)}
                          >
                            {yaRegistroAsistenciaHoy(suplente.id) ? 
                              <CheckCircleIcon sx={{ color: 'success.main' }} /> : 
                              <CheckCircleIcon />
                            }
                          </IconButton>
                        </span>
                      </Tooltip>
                      
                      {user?.rol === 'admin' && (
                        <>
                          <Tooltip title="Editar">
                            <IconButton
                              size="small"
                              color="primary"
                              onClick={() => openEditDialog(suplente)}
                            >
                              <EditIcon />
                            </IconButton>
                          </Tooltip>
                          
                          <Tooltip title="Eliminar">
                            <IconButton
                              size="small"
                              color="error"
                              onClick={() => openDeleteDialog(suplente)}
                            >
                              <DeleteIcon />
                            </IconButton>
                          </Tooltip>
                        </>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          component="div"
          count={suplentesFiltered.length}
          page={page}
          onPageChange={(event, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(event) => {
            setRowsPerPage(parseInt(event.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[5, 10, 25, 50]}
          labelRowsPerPage="Filas por página:"
          labelDisplayedRows={({ from, to, count }) => 
            `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`
          }
        />
      </Paper>

      {/* Dialog de edición */}
      <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>Editar Suplente</DialogTitle>
        <DialogContent>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Nombres"
                value={formData.nombres}
                onChange={(e) => handleInputChange('nombres', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Apellidos"
                value={formData.apellidos}
                onChange={(e) => handleInputChange('apellidos', e.target.value)}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Grado</InputLabel>
                <Select
                  value={formData.grado}
                  onChange={(e) => handleInputChange('grado', e.target.value)}
                  label="Grado"
                >
                  {GRADOS.map((grado) => (
                    <MenuItem key={grado} value={grado}>
                      {grado}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Jornada</InputLabel>
                <Select
                  value={formData.jornada}
                  onChange={(e) => handleInputChange('jornada', e.target.value)}
                  label="Jornada"
                >
                  {jornadas.map((jornada) => (
                    <MenuItem key={jornada.value} value={jornada.value}>
                      {jornada.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialog(false)}>Cancelar</Button>
          <Button onClick={handleEditarSuplente} variant="contained">
            Guardar Cambios
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog de eliminación */}
      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Confirmar Eliminación</DialogTitle>
        <DialogContent>
          <Typography>
            ¿Está seguro de que desea eliminar al suplente{' '}
            <strong>
              {selectedSuplente?.nombres} {selectedSuplente?.apellidos}
            </strong>
            ? Esta acción no se puede deshacer.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)}>Cancelar</Button>
          <Button onClick={handleEliminarSuplente} variant="contained" color="error">
            Eliminar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RegistroSuplentes;
