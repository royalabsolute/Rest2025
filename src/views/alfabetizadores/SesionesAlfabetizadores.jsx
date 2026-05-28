import { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  Card,
  CardContent,
  Alert,
  CircularProgress,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  WorkHistory as SessionIcon,
  Person as PersonIcon,
  DateRange as DateIcon,
  AccessTime as TimeIcon,
  Visibility as ViewIcon,
  GetApp as ExportIcon
} from '@mui/icons-material';

// Project imports
import MainCard from '../../components/Card/MainCard';
import ApiService from '../../services/ApiService';
import { useAuth } from '../../hooks/useAuth';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const SesionesAlfabetizadores = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const { user: _user } = useAuth();
  const [sesionesData, setSesionesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    alfabetizador: '',
    fechaInicio: '',
    fechaFin: '',
    estado: ''
  });

  useEffect(() => {
    cargarSesionesAlfabetizadores();
  }, []);

  const cargarSesionesAlfabetizadores = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Endpoint para obtener sesiones de trabajo de alfabetizadores
      const response = await ApiService.get('/secretary/alfabetizadores/sesiones');
      setSesionesData(response.data || []);
    } catch (error) {
      console.error('Error al cargar sesiones de alfabetizadores:', error);
      showError('Error al cargar las sesiones de trabajo de los alfabetizadores');
    } finally {
      setLoading(false);
    }
  };

  const formatearDuracion = (minutos) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas}h ${mins}m`;
  };

  const formatearFechaHora = (fechaHora) => {
    if (!fechaHora) return 'N/A';
    const fecha = new Date(fechaHora);
    return fecha.toLocaleString();
  };

  const handleFiltroChange = (campo, valor) => {
    setFiltros(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const aplicarFiltros = () => {
    cargarSesionesAlfabetizadores();
  };

  const exportarSesiones = () => {
    // Funcionalidad para exportar sesiones (CSV, Excel, etc.)
    console.log('Exportando sesiones...');
  };

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'activa':
        return 'success';
      case 'completada':
        return 'primary';
      case 'interrumpida':
        return 'warning';
      case 'cancelada':
        return 'error';
      default:
        return 'default';
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Grid container spacing={3}>
        {/* Header */}
        <Grid item xs={12}>
          <MainCard>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography variant="h4" gutterBottom>
                  <SessionIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Sesiones de Trabajo - Alfabetizadores
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Registro detallado de sesiones de trabajo
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<ExportIcon />}
                onClick={exportarSesiones}
              >
                Exportar
              </Button>
            </Box>
          </MainCard>
        </Grid>

        {/* Filtros */}
        <Grid item xs={12}>
          <MainCard>
            <Typography variant="h6" gutterBottom>Filtros</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={2.4}>
                <FormControl fullWidth>
                  <InputLabel>Alfabetizador</InputLabel>
                  <Select
                    value={filtros.alfabetizador}
                    onChange={(e) => handleFiltroChange('alfabetizador', e.target.value)}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    {/* Aquí se cargarían los alfabetizadores disponibles */}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2.4}>
                <TextField
                  fullWidth
                  type="date"
                  label="Fecha Inicio"
                  value={filtros.fechaInicio}
                  onChange={(e) => handleFiltroChange('fechaInicio', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={2.4}>
                <TextField
                  fullWidth
                  type="date"
                  label="Fecha Fin"
                  value={filtros.fechaFin}
                  onChange={(e) => handleFiltroChange('fechaFin', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={2.4}>
                <FormControl fullWidth>
                  <InputLabel>Estado</InputLabel>
                  <Select
                    value={filtros.estado}
                    onChange={(e) => handleFiltroChange('estado', e.target.value)}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    <MenuItem value="activa">Activa</MenuItem>
                    <MenuItem value="completada">Completada</MenuItem>
                    <MenuItem value="interrumpida">Interrumpida</MenuItem>
                    <MenuItem value="cancelada">Cancelada</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2.4}>
                <Button 
                  variant="contained" 
                  onClick={aplicarFiltros}
                  fullWidth
                  sx={{ height: '56px' }}
                >
                  Aplicar Filtros
                </Button>
              </Grid>
            </Grid>
          </MainCard>
        </Grid>

        {/* Estadísticas */}
        <Grid item xs={12}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Sesiones Hoy
                  </Typography>
                  <Typography variant="h4">
                    {sesionesData.filter(s => s.esHoy).length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Sesiones Activas
                  </Typography>
                  <Typography variant="h4">
                    {sesionesData.filter(s => s.estado === 'activa').length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Tiempo Total Hoy
                  </Typography>
                  <Typography variant="h4">
                    {formatearDuracion(sesionesData
                      .filter(s => s.esHoy)
                      .reduce((total, s) => total + (s.duracionMinutos || 0), 0)
                    )}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Promedio por Sesión
                  </Typography>
                  <Typography variant="h4">
                    {sesionesData.length > 0 ? 
                      formatearDuracion(Math.round(
                        sesionesData.reduce((total, s) => total + (s.duracionMinutos || 0), 0) / sesionesData.length
                      )) : '0h 0m'
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>

        {/* Tabla de Sesiones */}
        <Grid item xs={12}>
          <MainCard>
            {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Alfabetizador</TableCell>
                    <TableCell>Fecha/Hora Inicio</TableCell>
                    <TableCell>Fecha/Hora Fin</TableCell>
                    <TableCell>Duración</TableCell>
                    <TableCell>Estudiantes Atendidos</TableCell>
                    <TableCell>Estado</TableCell>
                    <TableCell>Acciones</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {sesionesData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} align="center">
                        <Typography variant="body2" color="textSecondary">
                          No hay sesiones de trabajo registradas
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    sesionesData.map((sesion, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
                            {sesion.alfabetizador || 'Sin asignar'}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <DateIcon sx={{ mr: 1, fontSize: 16 }} />
                            {formatearFechaHora(sesion.fechaHoraInicio)}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <DateIcon sx={{ mr: 1, fontSize: 16 }} />
                            {formatearFechaHora(sesion.fechaHoraFin)}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <TimeIcon sx={{ mr: 1, fontSize: 16 }} />
                            {formatearDuracion(sesion.duracionMinutos || 0)}
                          </Box>
                        </TableCell>
                        <TableCell>{sesion.estudiantesAtendidos || 0}</TableCell>
                        <TableCell>
                          <Chip 
                            label={sesion.estado || 'Desconocido'}
                            color={getEstadoColor(sesion.estado)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Tooltip title="Ver detalles">
                            <IconButton size="small">
                              <ViewIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </MainCard>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SesionesAlfabetizadores;
