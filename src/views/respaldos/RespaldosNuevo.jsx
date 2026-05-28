import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  Card,
  CardContent,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  LinearProgress,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  CloudDownload as DownloadIcon,
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Storage as StorageIcon,
  Description as DescriptionIcon,
  TableChart as TableChartIcon
} from '@mui/icons-material';
import ApiService from '../../services/ApiService';

const RespaldosNuevo = () => {
  const [respaldos, setRespaldos] = useState([]);
  const [estadisticas, setEstadisticas] = useState(null);
  const [loading, setLoading] = useState(false);
  const [creandoRespaldo, setCreandoRespaldo] = useState(false);
  const [mensaje, setMensaje] = useState({ tipo: '', texto: '' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tipoRespaldo, setTipoRespaldo] = useState('');
  const [formatoRespaldo, setFormatoRespaldo] = useState('');

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {
    await Promise.all([
      cargarRespaldos(),
      cargarEstadisticas()
    ]);
  };

  const cargarRespaldos = async () => {
    try {
      setLoading(true);
      await ApiService.initialize();
      const response = await ApiService.get('/respaldos');
      
      if (response.success) {
        setRespaldos(response.data);
      }
    } catch (error) {
      console.error('Error cargando respaldos:', error);
      mostrarMensaje('error', 'Error al cargar lista de respaldos');
    } finally {
      setLoading(false);
    }
  };

  const cargarEstadisticas = async () => {
    try {
      await ApiService.initialize();
      const response = await ApiService.get('/respaldos/estadisticas');
      
      if (response.success) {
        setEstadisticas(response.data);
      }
    } catch (error) {
      console.error('Error cargando estadísticas:', error);
    }
  };

  const crearRespaldo = async (formato, tipo = 'completo') => {
    setCreandoRespaldo(true);
    setTipoRespaldo(tipo);
    setFormatoRespaldo(formato);
    setDialogOpen(true);

    try {
      await ApiService.initialize();
      const endpoint = formato === 'sql' ? '/respaldos/crear/sql' : '/respaldos/crear/csv';
      const response = await ApiService.post(endpoint, { tipo });

      if (response.success) {
        mostrarMensaje('success', response.message);
        await cargarDatos();
      } else {
        mostrarMensaje('error', response.message || 'Error al crear respaldo');
      }
    } catch (error) {
      console.error('Error creando respaldo:', error);
      mostrarMensaje('error', error.response?.data?.message || 'Error al crear respaldo');
    } finally {
      setCreandoRespaldo(false);
      setTimeout(() => setDialogOpen(false), 1000);
    }
  };

  const descargarRespaldo = async (nombre) => {
    try {
      await ApiService.initialize();
      const response = await fetch(`${ApiService.baseURL}/respaldos/descargar/${encodeURIComponent(nombre)}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        mostrarMensaje('success', 'Descarga iniciada');
      } else {
        mostrarMensaje('error', 'Error al descargar respaldo');
      }
    } catch (error) {
      console.error('Error descargando respaldo:', error);
      mostrarMensaje('error', 'Error al descargar respaldo');
    }
  };

  const eliminarRespaldo = async (nombre) => {
    if (!window.confirm(`¿Está seguro de eliminar el respaldo "${nombre}"?`)) {
      return;
    }

    try {
      await ApiService.initialize();
      const response = await ApiService.delete(`/respaldos/${encodeURIComponent(nombre)}`);

      if (response.success) {
        mostrarMensaje('success', 'Respaldo eliminado exitosamente');
        await cargarDatos();
      }
    } catch (error) {
      console.error('Error eliminando respaldo:', error);
      mostrarMensaje('error', 'Error al eliminar respaldo');
    }
  };

  const mostrarMensaje = (tipo, texto) => {
    setMensaje({ tipo, texto });
    setTimeout(() => setMensaje({ tipo: '', texto: '' }), 5000);
  };

  const formatearFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getTipoColor = (tipo) => {
    return tipo === 'Completo' ? 'primary' : 'secondary';
  };

  const getFormatoColor = (formato) => {
    return formato === 'SQL' ? 'success' : 'info';
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Encabezado */}
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        mb: 3 
      }}>
        <Typography 
          variant="h4" 
          sx={{ 
            fontWeight: 600,
            color: '#1a237e'
          }}
        >
          Respaldos y Restauración
        </Typography>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={cargarDatos}
          disabled={loading}
        >
          Actualizar
        </Button>
      </Box>

      {/* Mensajes */}
      {mensaje.texto && (
        <Alert severity={mensaje.tipo} sx={{ mb: 3 }} onClose={() => setMensaje({ tipo: '', texto: '' })}>
          {mensaje.texto}
        </Alert>
      )}

      {/* Estadísticas */}
      {estadisticas && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6}>
            <Card sx={{ border: '1px solid #e0e0e0' }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Total de Respaldos
                </Typography>
                <Typography variant="h4" sx={{ color: '#1976d2', fontWeight: 600 }}>
                  {estadisticas.totalRespaldos}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Card sx={{ border: '1px solid #e0e0e0' }}>
              <CardContent>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Último Respaldo
                </Typography>
                <Typography variant="h6" sx={{ color: '#ff9800', fontWeight: 500 }}>
                  {estadisticas.ultimoRespaldo 
                    ? formatearFecha(estadisticas.ultimoRespaldo)
                    : 'Sin respaldos'}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Acciones de Creación */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6}>
          <Card elevation={2} sx={{ border: '2px solid #1976d2' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <DescriptionIcon sx={{ fontSize: 32, color: '#1976d2', mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a237e' }}>
                  Respaldo SQL
                </Typography>
              </Box>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                Genera un archivo SQL completo de la base de datos. Ideal para restauración completa del sistema.
              </Typography>
              <Button
                variant="contained"
                fullWidth
                onClick={() => crearRespaldo('sql', 'completo')}
                disabled={creandoRespaldo}
                startIcon={<StorageIcon />}
                sx={{ backgroundColor: '#1976d2' }}
              >
                Generar Respaldo SQL
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card elevation={2} sx={{ border: '2px solid #4caf50' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TableChartIcon sx={{ fontSize: 32, color: '#4caf50', mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a237e' }}>
                  Respaldo CSV
                </Typography>
              </Box>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                Exporta las tablas a archivos CSV. Perfecto para análisis de datos y compatibilidad con Excel.
              </Typography>
              <Button
                variant="contained"
                fullWidth
                onClick={() => crearRespaldo('csv', 'completo')}
                disabled={creandoRespaldo}
                startIcon={<TableChartIcon />}
                sx={{ backgroundColor: '#4caf50' }}
              >
                Generar CSV
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Lista de Respaldos */}
      <Card elevation={2}>
        <CardContent>
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 600, 
              color: '#1a237e',
              mb: 2,
              borderBottom: '2px solid #e0e0e0',
              pb: 1
            }}
          >
            Respaldos Disponibles
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <LinearProgress sx={{ width: '100%' }} />
            </Box>
          ) : respaldos.length === 0 ? (
            <Box sx={{ textAlign: 'center', p: 4 }}>
              <StorageIcon sx={{ fontSize: 64, color: '#bdbdbd', mb: 2 }} />
              <Typography variant="body1" color="textSecondary">
                No hay respaldos disponibles
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Crea tu primer respaldo usando los botones de arriba
              </Typography>
            </Box>
          ) : (
            <List>
              {respaldos.map((respaldo, index) => (
                <React.Fragment key={respaldo.nombre}>
                  <ListItem
                    sx={{
                      '&:hover': {
                        backgroundColor: '#f5f5f5'
                      },
                      borderRadius: 1,
                      mb: 1
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', mr: 2 }}>
                      {respaldo.formato === 'SQL' ? (
                        <DescriptionIcon sx={{ fontSize: 40, color: '#1976d2' }} />
                      ) : (
                        <TableChartIcon sx={{ fontSize: 40, color: '#4caf50' }} />
                      )}
                    </Box>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 500 }}>
                            {respaldo.nombre}
                          </Typography>
                          <Chip 
                            label={respaldo.tipo} 
                            color={getTipoColor(respaldo.tipo)} 
                            size="small" 
                          />
                          <Chip 
                            label={respaldo.formato} 
                            color={getFormatoColor(respaldo.formato)} 
                            size="small" 
                          />
                        </Box>
                      }
                      secondary={
                        <Box sx={{ mt: 0.5 }}>
                          <Typography variant="body2" color="textSecondary">
                            {respaldo.descripcion}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {formatearFecha(respaldo.fecha)} • {respaldo.tamano}
                          </Typography>
                        </Box>
                      }
                    />
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <Tooltip title="Descargar">
                        <IconButton
                          color="primary"
                          onClick={() => descargarRespaldo(respaldo.nombre)}
                        >
                          <DownloadIcon />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Eliminar">
                        <IconButton
                          color="error"
                          onClick={() => eliminarRespaldo(respaldo.nombre)}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </ListItem>
                  {index < respaldos.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          )}
        </CardContent>
      </Card>

      {/* Dialog de Progreso */}
      <Dialog open={dialogOpen} maxWidth="sm" fullWidth disableEscapeKeyDown>
        <DialogTitle sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          Creando Respaldo {formatoRespaldo.toUpperCase()}
        </DialogTitle>
        <DialogContent sx={{ mt: 3 }}>
          <Box sx={{ textAlign: 'center' }}>
            {creandoRespaldo ? (
              <>
                <StorageIcon sx={{ fontSize: 64, color: '#1976d2', mb: 2 }} />
                <Typography variant="body1" gutterBottom>
                  Generando respaldo {tipoRespaldo}...
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  Por favor espere, esto puede tomar varios segundos
                </Typography>
                <LinearProgress sx={{ mt: 2 }} />
              </>
            ) : (
              <>
                <Box 
                  sx={{ 
                    width: 64, 
                    height: 64, 
                    borderRadius: '50%',
                    backgroundColor: '#4caf50',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                    fontSize: 32
                  }}
                >
                  ✓
                </Box>
                <Typography variant="h6" color="success.main">
                  Respaldo creado exitosamente
                </Typography>
              </>
            )}
          </Box>
        </DialogContent>
        {!creandoRespaldo && (
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} variant="contained">
              Cerrar
            </Button>
          </DialogActions>
        )}
      </Dialog>
    </Box>
  );
};

export default RespaldosNuevo;
