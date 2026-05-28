import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  LinearProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  IconButton,
  Tooltip,
  Chip
} from '@mui/material';
import {
  RestaurantMenu as RestaurantIcon,
  PersonAdd as PersonAddIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Info as InfoIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
  Error as ErrorIcon
} from '@mui/icons-material';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';
import ApiService from '../../services/ApiService';
import GRADOS from '../../config/grados';

const ConfiguracionNueva = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError } = useNotification();
  // Estado: Cupos del Restaurante
  const [cupos, setCupos] = useState({
    limiteMaximo: 270,
    conteoActual: 0,
    cuposDisponibles: 270,
    porcentajeOcupacion: 0,
    cuposCompletos: false
  });
  const [nuevoLimite, setNuevoLimite] = useState(270);
  const [cargandoCupos, setCargandoCupos] = useState(false);
  const [guardandoLimite, setGuardandoLimite] = useState(false);

  // Estado: Crear Usuario
  const [nuevoUsuario, setNuevoUsuario] = useState({
    email: '',
    matricula: '',
    password: '',
    rol: 'estudiante',
    estado: 'validado',
    nombre: '',
    apellidos: '',
    fecha_nacimiento: '',
    telefono: '',
    grado: '',
    jornada: 'mañana',
    estrato: 1,
    grupo_etnico: 'ninguno',
    es_desplazado: 'no',
    acudiente_nombre: '',
    acudiente_apellidos: '',
    acudiente_cedula: '',
    acudiente_telefono: '',
    acudiente_email: ''
  });
  const [creandoUsuario, setCreandoUsuario] = useState(false);

  // Cargar estadísticas de cupos
  const cargarEstadisticasCupos = async () => {
    try {
      setCargandoCupos(true);
      await ApiService.initialize();
      const response = await ApiService.get('/configuracion/cupos/estadisticas');
      
      if (response && response.success && response.data) {
        setCupos(response.data);
        setNuevoLimite(response.data.limiteMaximo);
      }
    } catch (error) {
      console.error('Error cargando estadísticas de cupos:', error);
      // Mantener valores por defecto
    } finally {
      setCargandoCupos(false);
    }
  };

  useEffect(() => {
    cargarEstadisticasCupos();
  }, []);

  // Actualizar límite de cupos
  const actualizarLimiteCupos = async () => {
    try {
      setGuardandoLimite(true);
      await ApiService.initialize();
      const response = await ApiService.put('/configuracion/cupos/limite', {
        limite_cupos_restaurante: parseInt(nuevoLimite)
      });
      
      if (response && response.success) {
        showSuccess('Límite de cupos actualizado exitosamente');
        await cargarEstadisticasCupos();
      }
    } catch (error) {
      console.error('Error actualizando límite:', error);
      showError(error.response?.data?.message || 'Error al actualizar límite de cupos');
    } finally {
      setGuardandoLimite(false);
    }
  };

  // Crear usuario completo
  const crearUsuario = async () => {
    try {
      setCreandoUsuario(true);

      if (!nuevoUsuario.email || !nuevoUsuario.password || !nuevoUsuario.rol) {
        showError('Email, contraseña y rol son obligatorios');
        setCreandoUsuario(false);
        return;
      }

      if (nuevoUsuario.rol === 'estudiante' && (!nuevoUsuario.nombre || !nuevoUsuario.apellidos)) {
        showError('Para estudiantes, nombre y apellidos son obligatorios');
        setCreandoUsuario(false);
        return;
      }

      const datosUsuario = {
        email: nuevoUsuario.email,
        matricula: nuevoUsuario.matricula || null,
        password: nuevoUsuario.password,
        rol: nuevoUsuario.rol,
        estado: nuevoUsuario.estado
      };

      if (nuevoUsuario.rol === 'estudiante') {
        Object.assign(datosUsuario, {
          nombre: nuevoUsuario.nombre,
          apellidos: nuevoUsuario.apellidos,
          fecha_nacimiento: nuevoUsuario.fecha_nacimiento || null,
          telefono: nuevoUsuario.telefono || null,
          grado: nuevoUsuario.grado || 'Sin asignar',
          jornada: nuevoUsuario.jornada,
          estrato: parseInt(nuevoUsuario.estrato),
          grupo_etnico: nuevoUsuario.grupo_etnico,
          es_desplazado: nuevoUsuario.es_desplazado
        });

        if (nuevoUsuario.acudiente_nombre && nuevoUsuario.acudiente_apellidos && nuevoUsuario.acudiente_cedula) {
          Object.assign(datosUsuario, {
            acudiente_nombre: nuevoUsuario.acudiente_nombre,
            acudiente_apellidos: nuevoUsuario.acudiente_apellidos,
            acudiente_cedula: nuevoUsuario.acudiente_cedula,
            acudiente_telefono: nuevoUsuario.acudiente_telefono || null,
            acudiente_email: nuevoUsuario.acudiente_email || null
          });
        }
      }

      await ApiService.initialize();
      const response = await ApiService.post('/admin/usuarios/crear-completo', datosUsuario);
      
      if (response.status === 'SUCCESS') {
        showSuccess('Usuario creado exitosamente');
        
        // Limpiar formulario
        setNuevoUsuario({
          email: '',
          matricula: '',
          password: '',
          rol: 'estudiante',
          estado: 'validado',
          nombre: '',
          apellidos: '',
          fecha_nacimiento: '',
          telefono: '',
          grado: '',
          jornada: 'mañana',
          estrato: 1,
          grupo_etnico: 'ninguno',
          es_desplazado: 'no',
          acudiente_nombre: '',
          acudiente_apellidos: '',
          acudiente_cedula: '',
          acudiente_telefono: '',
          acudiente_email: ''
        });

        if (nuevoUsuario.rol === 'estudiante') {
          await cargarEstadisticasCupos();
        }
      }
    } catch (error) {
      console.error('Error creando usuario:', error);
      showError(error.response?.data?.message || 'Error al crear usuario');
    } finally {
      setCreandoUsuario(false);
    }
  };

  const handleUsuarioChange = (campo, valor) => {
    setNuevoUsuario(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const getProgressColor = () => {
    if (cupos.porcentajeOcupacion >= 90) return '#f44336';
    if (cupos.porcentajeOcupacion >= 70) return '#ff9800';
    return '#4caf50';
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, color: '#1a237e', mb: 1 }}>
          Configuración del Sistema
        </Typography>
        <Typography variant="body2" color="textSecondary">
          Gestiona el límite de cupos del restaurante y crea usuarios del sistema
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {/* SECCIÓN 1: Límite de Cupos */}
        <Grid item xs={12}>
          <Card 
            elevation={2} 
            sx={{ 
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider'
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" justifyContent="space-between" mb={3}>
                <Box display="flex" alignItems="center" gap={1.5}>
                  <Box 
                    sx={{ 
                      bgcolor: '#e3f2fd', 
                      p: 1.5, 
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <RestaurantIcon sx={{ color: '#1976d2', fontSize: 28 }} />
                  </Box>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a237e' }}>
                      Límite de Cupos del Restaurante
                    </Typography>
                    <Typography variant="caption" color="textSecondary">
                      Control de capacidad máxima de estudiantes
                    </Typography>
                  </Box>
                </Box>
                <Tooltip title="Recargar estadísticas">
                  <IconButton 
                    onClick={cargarEstadisticasCupos} 
                    disabled={cargandoCupos}
                    sx={{ 
                      bgcolor: '#f5f5f5',
                      '&:hover': { bgcolor: '#e0e0e0' }
                    }}
                  >
                    <RefreshIcon />
                  </IconButton>
                </Tooltip>
              </Box>

              {/* Estado Actual - Tarjeta de estadísticas */}
              <Card sx={{ bgcolor: '#fafafa', mb: 3, border: '1px solid #e0e0e0' }}>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                      Estado Actual
                    </Typography>
                    {cupos.cuposCompletos ? (
                      <Chip 
                        icon={<ErrorIcon />} 
                        label="Cupos Completos" 
                        color="error" 
                        size="small"
                      />
                    ) : cupos.porcentajeOcupacion >= 70 ? (
                      <Chip 
                        icon={<WarningIcon />} 
                        label="Capacidad Media" 
                        color="warning" 
                        size="small"
                      />
                    ) : (
                      <Chip 
                        icon={<CheckCircleIcon />} 
                        label="Disponible" 
                        color="success" 
                        size="small"
                      />
                    )}
                  </Box>

                  <Grid container spacing={2} mb={2}>
                    <Grid item xs={12} md={4}>
                      <Box textAlign="center">
                        <Typography variant="h4" sx={{ fontWeight: 700, color: getProgressColor() }}>
                          {cupos.conteoActual}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Estudiantes Registrados
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Box textAlign="center">
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#1976d2' }}>
                          {cupos.limiteMaximo}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Límite Máximo
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={4}>
                      <Box textAlign="center">
                        <Typography variant="h4" sx={{ fontWeight: 700, color: '#757575' }}>
                          {cupos.cuposDisponibles}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          Cupos Disponibles
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>

                  <Box>
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body2" color="textSecondary">
                        Ocupación
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {cupos.porcentajeOcupacion}%
                      </Typography>
                    </Box>
                    <LinearProgress 
                      variant="determinate" 
                      value={cupos.porcentajeOcupacion} 
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        bgcolor: '#e0e0e0',
                        '& .MuiLinearProgress-bar': {
                          bgcolor: getProgressColor(),
                          borderRadius: 4
                        }
                      }}
                    />
                  </Box>
                </CardContent>
              </Card>

              {cupos.cuposCompletos && (
                <Alert severity="error" sx={{ mb: 3 }} icon={<ErrorIcon />}>
                  <Typography variant="body2">
                    Los cupos del restaurante están completos. No se pueden registrar más estudiantes hasta que se aumente el límite.
                  </Typography>
                </Alert>
              )}

              <Divider sx={{ my: 3 }} />

              {/* Actualizar Límite */}
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                Modificar Límite de Cupos
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} md={8}>
                  <TextField
                    fullWidth
                    label="Nuevo Límite de Cupos"
                    type="number"
                    value={nuevoLimite}
                    onChange={(e) => setNuevoLimite(e.target.value)}
                    InputProps={{
                      inputProps: { min: 1 }
                    }}
                    helperText="Número máximo de estudiantes que pueden registrarse"
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <Button
                    fullWidth
                    variant="contained"
                    size="large"
                    startIcon={<SaveIcon />}
                    onClick={actualizarLimiteCupos}
                    disabled={guardandoLimite || !nuevoLimite || nuevoLimite < 1}
                    sx={{ 
                      height: 56,
                      textTransform: 'none',
                      fontWeight: 600
                    }}
                  >
                    {guardandoLimite ? 'Guardando...' : 'Actualizar Límite'}
                  </Button>
                </Grid>
              </Grid>

              <Alert severity="info" sx={{ mt: 2 }} icon={<InfoIcon />}>
                <Typography variant="body2">
                  Cuando se alcance el límite establecido, los nuevos usuarios recibirán un mensaje indicando que los cupos están completos y no podrán completar el registro.
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* SECCIÓN 2: Crear Usuario */}
        <Grid item xs={12}>
          <Card 
            elevation={2} 
            sx={{ 
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider'
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box display="flex" alignItems="center" gap={1.5} mb={3}>
                <Box 
                  sx={{ 
                    bgcolor: '#e8f5e9', 
                    p: 1.5, 
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <PersonAddIcon sx={{ color: '#2e7d32', fontSize: 28 }} />
                </Box>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 600, color: '#1a237e' }}>
                    Crear Nuevo Usuario
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Registra usuarios de cualquier rol con todos sus datos
                  </Typography>
                </Box>
              </Box>

              <Grid container spacing={3}>
                {/* Datos Básicos */}
                <Grid item xs={12}>
                  <Divider textAlign="left">
                    <Chip label="Datos Básicos del Usuario" color="primary" variant="outlined" />
                  </Divider>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    required
                    fullWidth
                    label="Email"
                    type="email"
                    value={nuevoUsuario.email}
                    onChange={(e) => handleUsuarioChange('email', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Matrícula"
                    value={nuevoUsuario.matricula}
                    onChange={(e) => handleUsuarioChange('matricula', e.target.value)}
                    helperText="Opcional, excepto para estudiantes"
                  />
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    required
                    fullWidth
                    label="Contraseña"
                    type="password"
                    value={nuevoUsuario.password}
                    onChange={(e) => handleUsuarioChange('password', e.target.value)}
                  />
                </Grid>

                <Grid item xs={12} md={3}>
                  <FormControl fullWidth required>
                    <InputLabel>Rol</InputLabel>
                    <Select
                      value={nuevoUsuario.rol}
                      label="Rol"
                      onChange={(e) => handleUsuarioChange('rol', e.target.value)}
                    >
                      <MenuItem value="estudiante">Estudiante</MenuItem>
                      <MenuItem value="alfabetizador">Alfabetizador</MenuItem>
                      <MenuItem value="docente">Docente</MenuItem>
                      <MenuItem value="secretaria">Secretaria</MenuItem>
                      <MenuItem value="coordinador_convivencia">Coordinador de Convivencia</MenuItem>
                      <MenuItem value="admin">Administrador</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={3}>
                  <FormControl fullWidth required>
                    <InputLabel>Estado</InputLabel>
                    <Select
                      value={nuevoUsuario.estado}
                      label="Estado"
                      onChange={(e) => handleUsuarioChange('estado', e.target.value)}
                    >
                      <MenuItem value="pendiente">Pendiente</MenuItem>
                      <MenuItem value="validado">Validado</MenuItem>
                      <MenuItem value="rechazado">Rechazado</MenuItem>
                      <MenuItem value="suspendido">Suspendido</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                {/* Datos del Estudiante (solo si rol = estudiante) */}
                {nuevoUsuario.rol === 'estudiante' && (
                  <>
                    <Grid item xs={12}>
                      <Divider textAlign="left">
                        <Chip label="Datos del Estudiante" color="secondary" variant="outlined" />
                      </Divider>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        required
                        fullWidth
                        label="Nombre"
                        value={nuevoUsuario.nombre}
                        onChange={(e) => handleUsuarioChange('nombre', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        required
                        fullWidth
                        label="Apellidos"
                        value={nuevoUsuario.apellidos}
                        onChange={(e) => handleUsuarioChange('apellidos', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Fecha de Nacimiento"
                        type="date"
                        value={nuevoUsuario.fecha_nacimiento}
                        onChange={(e) => handleUsuarioChange('fecha_nacimiento', e.target.value)}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Teléfono"
                        value={nuevoUsuario.telefono}
                        onChange={(e) => handleUsuarioChange('telefono', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Grado"
                        value={nuevoUsuario.grado}
                        onChange={(e) => handleUsuarioChange('grado', e.target.value)}
                        placeholder="Ej: 6, 7, 8, 9, 10, 11"
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel>Jornada</InputLabel>
                        <Select
                          value={nuevoUsuario.jornada}
                          label="Jornada"
                          onChange={(e) => handleUsuarioChange('jornada', e.target.value)}
                        >
                          <MenuItem value="mañana">Mañana</MenuItem>
                          <MenuItem value="tarde">Tarde</MenuItem>
                          <MenuItem value="completa">Completa</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel>Estrato</InputLabel>
                        <Select
                          value={nuevoUsuario.estrato}
                          label="Estrato"
                          onChange={(e) => handleUsuarioChange('estrato', e.target.value)}
                        >
                          {[1, 2, 3, 4, 5, 6].map(e => (
                            <MenuItem key={e} value={e}>{e}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel>Grupo Étnico</InputLabel>
                        <Select
                          value={nuevoUsuario.grupo_etnico}
                          label="Grupo Étnico"
                          onChange={(e) => handleUsuarioChange('grupo_etnico', e.target.value)}
                        >
                          <MenuItem value="ninguno">Ninguno</MenuItem>
                          <MenuItem value="indigena">Indígena</MenuItem>
                          <MenuItem value="afrodescendiente">Afrodescendiente</MenuItem>
                          <MenuItem value="rom">ROM (Gitano)</MenuItem>
                          <MenuItem value="raizal">Raizal</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <InputLabel>¿Es Desplazado?</InputLabel>
                        <Select
                          value={nuevoUsuario.es_desplazado}
                          label="¿Es Desplazado?"
                          onChange={(e) => handleUsuarioChange('es_desplazado', e.target.value)}
                        >
                          <MenuItem value="no">No</MenuItem>
                          <MenuItem value="si">Sí</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    {/* Datos del Acudiente */}
                    <Grid item xs={12}>
                      <Divider textAlign="left">
                        <Chip label="Datos del Acudiente (Opcional)" variant="outlined" />
                      </Divider>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Nombre del Acudiente"
                        value={nuevoUsuario.acudiente_nombre}
                        onChange={(e) => handleUsuarioChange('acudiente_nombre', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label="Apellidos del Acudiente"
                        value={nuevoUsuario.acudiente_apellidos}
                        onChange={(e) => handleUsuarioChange('acudiente_apellidos', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Cédula del Acudiente"
                        value={nuevoUsuario.acudiente_cedula}
                        onChange={(e) => handleUsuarioChange('acudiente_cedula', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Teléfono del Acudiente"
                        value={nuevoUsuario.acudiente_telefono}
                        onChange={(e) => handleUsuarioChange('acudiente_telefono', e.target.value)}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        label="Email del Acudiente"
                        type="email"
                        value={nuevoUsuario.acudiente_email}
                        onChange={(e) => handleUsuarioChange('acudiente_email', e.target.value)}
                      />
                    </Grid>
                  </>
                )}

                {/* Botones de Acción */}
                <Grid item xs={12}>
                  <Box display="flex" gap={2} justifyContent="flex-end" mt={2}>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setNuevoUsuario({
                          email: '',
                          matricula: '',
                          password: '',
                          rol: 'estudiante',
                          estado: 'validado',
                          nombre: '',
                          apellidos: '',
                          fecha_nacimiento: '',
                          telefono: '',
                          grado: '',
                          jornada: 'mañana',
                          estrato: 1,
                          grupo_etnico: 'ninguno',
                          es_desplazado: 'no',
                          acudiente_nombre: '',
                          acudiente_apellidos: '',
                          acudiente_cedula: '',
                          acudiente_telefono: '',
                          acudiente_email: ''
                        });
                      }}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      Limpiar Formulario
                    </Button>
                    <Button
                      variant="contained"
                      color="primary"
                      size="large"
                      startIcon={<PersonAddIcon />}
                      onClick={crearUsuario}
                      disabled={creandoUsuario}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {creandoUsuario ? 'Creando Usuario...' : 'Crear Usuario'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default ConfiguracionNueva;
