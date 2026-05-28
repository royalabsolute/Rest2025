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
  MenuItem
} from '@mui/material';
import {
  AccessTime as TimeIcon,
  Person as PersonIcon,
  DateRange as DateIcon
} from '@mui/icons-material';

// Project imports
import MainCard from '../../components/Card/MainCard';
import ApiService from '../../services/ApiService';
import { useAuth } from '../../hooks/useAuth';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const HorasAlfabetizadores = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const { user: _user } = useAuth();
  const [horasData, setHorasData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState({
    alfabetizador: '',
    fechaInicio: '',
    fechaFin: ''
  });

  useEffect(() => {
    cargarHorasAlfabetizadores();
  }, []);

  const cargarHorasAlfabetizadores = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Endpoint para obtener horas de trabajo de alfabetizadores
      const response = await ApiService.get('/secretary/alfabetizadores/horas');
      setHorasData(response.data || []);
    } catch (error) {
      console.error('Error al cargar horas de alfabetizadores:', error);
      showError('Error al cargar las horas de trabajo de los alfabetizadores');
    } finally {
      setLoading(false);
    }
  };

  const formatearHoras = (minutos) => {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${horas}h ${mins}m`;
  };

  const handleFiltroChange = (campo, valor) => {
    setFiltros(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const aplicarFiltros = () => {
    // Aquí se aplicarían los filtros a los datos
    cargarHorasAlfabetizadores();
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
            <Typography variant="h4" gutterBottom>
              <TimeIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Control de Horas - Alfabetizadores
            </Typography>
            <Typography variant="body2" color="textSecondary">
              Monitoreo de horas trabajadas por alfabetizadores
            </Typography>
          </MainCard>
        </Grid>

        {/* Filtros */}
        <Grid item xs={12}>
          <MainCard>
            <Typography variant="h6" gutterBottom>Filtros</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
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
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  type="date"
                  label="Fecha Inicio"
                  value={filtros.fechaInicio}
                  onChange={(e) => handleFiltroChange('fechaInicio', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  type="date"
                  label="Fecha Fin"
                  value={filtros.fechaFin}
                  onChange={(e) => handleFiltroChange('fechaFin', e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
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
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Alfabetizadores Activos
                  </Typography>
                  <Typography variant="h4">
                    {horasData.length}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Horas Totales del Mes
                  </Typography>
                  <Typography variant="h4">
                    {formatearHoras(horasData.reduce((total, item) => total + (item.horasMes || 0), 0))}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Promedio Horas/Día
                  </Typography>
                  <Typography variant="h4">
                    {horasData.length > 0 ? 
                      formatearHoras(Math.round(horasData.reduce((total, item) => total + (item.horasPromedio || 0), 0) / horasData.length))
                      : '0h 0m'
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Grid>

        {/* Tabla de Horas */}
        <Grid item xs={12}>
          <MainCard>
            {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Alfabetizador</TableCell>
                    <TableCell>Email</TableCell>
                    <TableCell>Horas Esta Semana</TableCell>
                    <TableCell>Horas Este Mes</TableCell>
                    <TableCell>Último Acceso</TableCell>
                    <TableCell>Estado</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {horasData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        <Typography variant="body2" color="textSecondary">
                          No hay datos de horas disponibles
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    horasData.map((alfabetizador, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <PersonIcon sx={{ mr: 1, color: 'primary.main' }} />
                            {alfabetizador.nombre || 'Sin nombre'}
                          </Box>
                        </TableCell>
                        <TableCell>{alfabetizador.email || 'Sin email'}</TableCell>
                        <TableCell>{formatearHoras(alfabetizador.horasSemana || 0)}</TableCell>
                        <TableCell>{formatearHoras(alfabetizador.horasMes || 0)}</TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            <DateIcon sx={{ mr: 1, fontSize: 16 }} />
                            {alfabetizador.ultimoAcceso ? 
                              new Date(alfabetizador.ultimoAcceso).toLocaleDateString() : 
                              'Nunca'
                            }
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={alfabetizador.activo ? 'Activo' : 'Inactivo'}
                            color={alfabetizador.activo ? 'success' : 'default'}
                            size="small"
                          />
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

export default HorasAlfabetizadores;
