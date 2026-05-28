import React, { useState, useEffect } from 'react';
import {
  Box,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Chip,
  Stack,
  CircularProgress
} from '@mui/material';
import {
  PlayArrow as PlayIcon,
  Stop as StopIcon,
  AccessTime as ClockIcon
} from '@mui/icons-material';
import { useNotification } from '../../contexts/NotificationContext';
import ApiService from '../../services/ApiService';

/**
 * Componente para gestionar sesiones de trabajo del alfabetizador
 * Permite iniciar, cerrar y visualizar sesión activa
 */
const SessionManager = ({ onSessionChange }) => {
  const [sesionActiva, setSesionActiva] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tiempoTranscurrido, setTiempoTranscurrido] = useState('00:00:00');
  const { showSuccess, showError } = useNotification();

  // Cargar sesión activa al montar el componente
  useEffect(() => {
    verificarSesionActiva();
  }, []);

  // Actualizar el contador de tiempo cada segundo si hay sesión activa
  useEffect(() => {
    let interval;
    if (sesionActiva) {
      interval = setInterval(() => {
        actualizarTiempo();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sesionActiva]);

  /**
   * Verificar si hay una sesión activa
   */
  const verificarSesionActiva = async () => {
    try {
      const response = await ApiService.get('/sesiones/activa');
      if (response.data?.sesionActiva) {
        setSesionActiva(response.data.sesionActiva);
      }
    } catch (error) {
      console.error('Error verificando sesión activa:', error);
    }
  };

  /**
   * Calcular tiempo transcurrido desde el inicio de la sesión
   */
  const actualizarTiempo = () => {
    if (!sesionActiva?.hora_inicio) return;

    const inicio = new Date(sesionActiva.hora_inicio);
    const ahora = new Date();
    const diferencia = Math.floor((ahora - inicio) / 1000); // segundos

    const horas = Math.floor(diferencia / 3600);
    const minutos = Math.floor((diferencia % 3600) / 60);
    const segundos = diferencia % 60;

    setTiempoTranscurrido(
      `${String(horas).padStart(2, '0')}:${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`
    );
  };

  /**
   * Iniciar nueva sesión de trabajo
   */
  const iniciarSesion = async () => {
    try {
      setLoading(true);
      const response = await ApiService.post('/sesiones/iniciar', {
        tipo_sesion: 'alfabetizacion'
      });

      if (response.status === 'SUCCESS') {
        setSesionActiva(response.data.sesion);
        showSuccess('Sesión iniciada exitosamente');
        setDialogOpen(false);
        
        // Notificar al componente padre
        if (onSessionChange) {
          onSessionChange(response.data.sesion);
        }
      }
    } catch (error) {
      console.error('Error iniciando sesión:', error);
      showError(error.response?.data?.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Cerrar sesión activa
   */
  const cerrarSesion = async () => {
    if (!sesionActiva?.id) return;

    try {
      setLoading(true);
      const response = await ApiService.put(`/sesiones/cerrar/${sesionActiva.id}`);

      if (response.status === 'SUCCESS') {
        const sesionFinalizada = response.data.sesion;
        showSuccess(
          `Sesión cerrada. Trabajaste ${sesionFinalizada.total_horas?.toFixed(2)} horas`
        );
        setSesionActiva(null);
        setTiempoTranscurrido('00:00:00');
        setDialogOpen(false);

        // Notificar al componente padre
        if (onSessionChange) {
          onSessionChange(null);
        }
      }
    } catch (error) {
      console.error('Error cerrando sesión:', error);
      showError(error.response?.data?.message || 'Error al cerrar sesión');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Abrir diálogo de confirmación
   */
  const handleFabClick = () => {
    setDialogOpen(true);
  };

  return (
    <>
      {/* Botón flotante */}
      <Fab
        color={sesionActiva ? 'error' : 'primary'}
        aria-label={sesionActiva ? 'cerrar-sesion' : 'iniciar-sesion'}
        onClick={handleFabClick}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1000
        }}
      >
        {sesionActiva ? <StopIcon /> : <PlayIcon />}
      </Fab>

      {/* Indicador de sesión activa (chip flotante) */}
      {sesionActiva && (
        <Chip
          icon={<ClockIcon />}
          label={tiempoTranscurrido}
          color="success"
          sx={{
            position: 'fixed',
            bottom: 96,
            right: 24,
            zIndex: 1000,
            fontWeight: 600,
            fontSize: '1rem',
            height: 40,
            px: 1
          }}
        />
      )}

      {/* Diálogo de confirmación */}
      <Dialog
        open={dialogOpen}
        onClose={() => !loading && setDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {sesionActiva ? 'Cerrar Sesión de Trabajo' : 'Iniciar Sesión de Trabajo'}
        </DialogTitle>
        <DialogContent>
          {sesionActiva ? (
            <Stack spacing={2}>
              <Typography>
                ¿Deseas cerrar tu sesión de trabajo actual?
              </Typography>
              <Box
                sx={{
                  bgcolor: 'success.light',
                  p: 2,
                  borderRadius: 1,
                  textAlign: 'center'
                }}
              >
                <Typography variant="h6" color="success.dark">
                  Tiempo trabajado
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, my: 1 }}>
                  {tiempoTranscurrido}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Inicio: {new Date(sesionActiva.hora_inicio).toLocaleTimeString()}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                Se calcularán automáticamente las horas trabajadas y los estudiantes atendidos.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={2}>
              <Typography>
                ¿Deseas iniciar una nueva sesión de trabajo?
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Se registrará la hora de inicio y podrás cerrarla cuando termines tu jornada.
                El sistema contará automáticamente los estudiantes que atiendas.
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color={sesionActiva ? 'error' : 'primary'}
            onClick={sesionActiva ? cerrarSesion : iniciarSesion}
            disabled={loading}
            startIcon={loading && <CircularProgress size={20} />}
          >
            {loading
              ? 'Procesando...'
              : sesionActiva
              ? 'Cerrar Sesión'
              : 'Iniciar Sesión'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default SessionManager;
