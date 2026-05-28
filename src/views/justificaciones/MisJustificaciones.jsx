import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  TextField,
  InputAdornment,
  Fab
} from '@mui/material';
import {
  Assignment as AssignmentIcon,
  Add as AddIcon,
  Visibility as ViewIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Schedule as ScheduleIcon,
  Search as SearchIcon,
  AttachFile as AttachFileIcon
} from '@mui/icons-material';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import ApiService from '../../services/ApiService';
import { useNavigate } from 'react-router-dom';
import MainCard from 'components/Card/MainCard';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const MisJustificaciones = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const navigate = useNavigate();
  
  const [justificaciones, setJustificaciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedJustificacion, setSelectedJustificacion] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pendientes: 0,
    aprobadas: 0,
    rechazadas: 0
  });

  useEffect(() => {
    fetchMisJustificaciones();
  }, []);

  const fetchMisJustificaciones = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await ApiService.get('/justificaciones/mis-justificaciones');

      if (response.success) {
        setJustificaciones(response.data || []);
        
        // Calcular estadísticas
        const data = response.data || [];
        setStats({
          total: data.length,
          pendientes: data.filter(j => j.estado === 'pendiente').length,
          aprobadas: data.filter(j => j.estado === 'aprobada').length,
          rechazadas: data.filter(j => j.estado === 'rechazada').length
        });
      } else {
        showError('Error al cargar las justificaciones');
        setJustificaciones([]);
      }
    } catch (error) {
      console.error('Error:', error);
      showError('Error de conexión al cargar las justificaciones');
      setJustificaciones([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredJustificaciones = justificaciones.filter(justificacion => {
    const searchLower = searchTerm.toLowerCase();
    return (
      justificacion.motivo?.toLowerCase().includes(searchLower) ||
      justificacion.descripcion?.toLowerCase().includes(searchLower) ||
      justificacion.estado?.toLowerCase().includes(searchLower)
    );
  });

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'pendiente':
        return 'warning';
      case 'aprobada':
        return 'success';
      case 'rechazada':
        return 'error';
      default:
        return 'default';
    }
  };

  const getEstadoIcon = (estado) => {
    switch (estado) {
      case 'pendiente':
        return <ScheduleIcon />;
      case 'aprobada':
        return <CheckCircleIcon />;
      case 'rechazada':
        return <CancelIcon />;
      default:
        return <ScheduleIcon />;
    }
  };

  const handleViewDetails = (justificacion) => {
    setSelectedJustificacion(justificacion);
    setDetailDialogOpen(true);
  };

  const formatFecha = (fecha) => {
    if (!fecha) return 'N/A';
    try {
      return format(new Date(fecha), 'dd/MM/yyyy', { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  const formatFechaCompleta = (fecha) => {
    if (!fecha) return 'N/A';
    try {
      return format(new Date(fecha), 'dd/MM/yyyy HH:mm', { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <MainCard>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" gutterBottom>
            <AssignmentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
            Mis Justificaciones
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Historial completo de sus justificaciones de ausencia
          </Typography>
        </Box>

        {/* Estadísticas */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary">
                  {stats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="warning.main">
                  {stats.pendientes}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Pendientes
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="success.main">
                  {stats.aprobadas}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Aprobadas
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="error.main">
                  {stats.rechazadas}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Rechazadas
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Buscador */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              placeholder="Buscar por motivo, descripción o estado..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/justificaciones/crear')}
              fullWidth
            >
              Nueva Justificación
            </Button>
          </Grid>
        </Grid>

        {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}

        {/* Tabla de justificaciones */}
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha de Ausencia</TableCell>
                <TableCell>Motivo</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Fecha de Solicitud</TableCell>
                <TableCell>Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredJustificaciones.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                      {searchTerm ? 'No se encontraron justificaciones que coincidan con la búsqueda' : 'No tienes justificaciones registradas'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredJustificaciones.map((justificacion) => (
                  <TableRow key={justificacion.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {formatFecha(justificacion.fecha_ausencia)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {justificacion.motivo}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        icon={getEstadoIcon(justificacion.estado)}
                        label={justificacion.estado?.charAt(0).toUpperCase() + justificacion.estado?.slice(1)}
                        color={getEstadoColor(justificacion.estado)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatFecha(justificacion.fecha_solicitud)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <IconButton
                        size="small"
                        onClick={() => handleViewDetails(justificacion)}
                        color="primary"
                      >
                        <ViewIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Botón flotante para nueva justificación */}
        <Fab
          color="primary"
          aria-label="nueva justificación"
          sx={{ position: 'fixed', bottom: 16, right: 16 }}
          onClick={() => navigate('/justificaciones/crear')}
        >
          <AddIcon />
        </Fab>

        {/* Dialog de detalles */}
        <Dialog
          open={detailDialogOpen}
          onClose={() => setDetailDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Detalles de la Justificación
          </DialogTitle>
          <DialogContent>
            {selectedJustificacion && (
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Fecha de Ausencia:
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {formatFecha(selectedJustificacion.fecha_ausencia)}
                  </Typography>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Estado:
                  </Typography>
                  <Chip
                    icon={getEstadoIcon(selectedJustificacion.estado)}
                    label={selectedJustificacion.estado?.charAt(0).toUpperCase() + selectedJustificacion.estado?.slice(1)}
                    color={getEstadoColor(selectedJustificacion.estado)}
                    sx={{ mb: 2 }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" gutterBottom>
                    Motivo:
                  </Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {selectedJustificacion.motivo}
                  </Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" gutterBottom>
                    Descripción:
                  </Typography>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50', mb: 2 }}>
                    <Typography variant="body2">
                      {selectedJustificacion.descripcion}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} md={6}>
                  <Typography variant="subtitle2" gutterBottom>
                    Fecha de Solicitud:
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    {formatFechaCompleta(selectedJustificacion.fecha_solicitud)}
                  </Typography>
                </Grid>
                {selectedJustificacion.fecha_revision && (
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Fecha de Revisión:
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {formatFechaCompleta(selectedJustificacion.fecha_revision)}
                    </Typography>
                  </Grid>
                )}
                {selectedJustificacion.revisado_por && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Revisado por:
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      {selectedJustificacion.revisado_por}
                    </Typography>
                  </Grid>
                )}
                {selectedJustificacion.comentario_secretaria && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Comentarios:
                    </Typography>
                    <Alert 
                      severity={selectedJustificacion.estado === 'aprobada' ? 'success' : 'error'}
                      sx={{ mb: 2 }}
                    >
                      {selectedJustificacion.comentario_secretaria}
                    </Alert>
                  </Grid>
                )}
                {selectedJustificacion.documento_adjunto && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>
                      Documento Adjunto:
                    </Typography>
                    <Button
                      startIcon={<AttachFileIcon />}
                      onClick={() => window.open(selectedJustificacion.documento_adjunto, '_blank')}
                    >
                      Ver Documento
                    </Button>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogActions>
        </Dialog>
      </MainCard>
    </Box>
  );
};

export default MisJustificaciones;
