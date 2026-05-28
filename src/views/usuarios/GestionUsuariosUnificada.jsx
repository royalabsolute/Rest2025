import { useState, useEffect, useCallback } from 'react';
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
  IconButton,
  Tooltip,
  Alert,
  Snackbar,
  Tabs,
  Tab,
  Badge,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import {
  CheckCircle as CheckIcon,
  Cancel as RejectIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  RestoreFromTrash as RestoreIcon,
  Close as CloseIcon
} from '@mui/icons-material';

// Project imports
import MainCard from 'components/Card/MainCard';
import UniversalSearch from 'components/UniversalSearch/UniversalSearch';
import ApiService from 'services/ApiService';
import useRoleBasedApi from 'hooks/useRoleBasedApi';
import GRADOS from '../../config/grados';
import { useAuth } from '../../hooks/useAuth';

const GestionUsuariosUnificada = () => {
  // 🔥 TIMESTAMP: 2025-10-30 22:45 - VERSIÓN CON TODOS LOS CAMPOS
  console.log('🔥 GestionUsuariosUnificada cargado - VERSIÓN ACTUALIZADA 22:45');
  
  const { endpoints } = useRoleBasedApi();
  const { user } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [filteredUsuarios, setFilteredUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notification, setNotification] = useState({ open: false, message: '', type: 'success' });
  const [tabValue, setTabValue] = useState(0);

  // Estados para el modal de edición
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editForm, setEditForm] = useState({
    nombre: '',
    apellidos: '',
    email: '',
    matricula: '',
    rol: 'estudiante',
    password: '',
    grado: '',
    jornada: 'mañana',
    estrato: 2,
    telefono: '',
    fecha_nacimiento: '',
    acudiente_nombre: '',
    acudiente_apellidos: '',
    acudiente_cedula: '',
    acudiente_telefono: '',
    acudiente_email: ''
  });

  // Contadores para badges
  const [stats, setStats] = useState({
    total: 0,
    pendientes: 0,
    validados: 0,
    rechazados: 0,
    suspendidos: 0
  });

  const cargarUsuarios = useCallback(async () => {
    try {
      setLoading(true);
      
      // Usar endpoints basados en rol para obtener todos los tipos de usuarios
      const [pendientesRes, validadosRes, rechazadosRes, suspendidosRes] = await Promise.allSettled([
        ApiService.get(endpoints.students.pending),
        ApiService.get(endpoints.students.validated), 
        ApiService.get(endpoints.students.rejected),
        ApiService.get(endpoints.students.suspended)
      ]);

      let todosUsuarios = [];

      // Procesar usuarios pendientes
      if (pendientesRes.status === 'fulfilled' && pendientesRes.value?.data?.data) {
        const pendientes = Array.isArray(pendientesRes.value.data.data) 
          ? pendientesRes.value.data.data.map(e => ({ ...e, estado: 'pendiente' }))
          : [];
        todosUsuarios = [...todosUsuarios, ...pendientes];
      }

      // Procesar usuarios validados
      if (validadosRes.status === 'fulfilled' && validadosRes.value?.data?.data) {
        const validados = Array.isArray(validadosRes.value.data.data) 
          ? validadosRes.value.data.data.map(e => ({ ...e, estado: 'validado' }))
          : [];
        todosUsuarios = [...todosUsuarios, ...validados];
      }

      // Procesar usuarios rechazados
      if (rechazadosRes.status === 'fulfilled' && rechazadosRes.value?.data?.data) {
        const rechazados = Array.isArray(rechazadosRes.value.data.data) 
          ? rechazadosRes.value.data.data.map(e => ({ ...e, estado: 'rechazado' }))
          : [];
        todosUsuarios = [...todosUsuarios, ...rechazados];
      }

      // Procesar usuarios suspendidos
      if (suspendidosRes.status === 'fulfilled' && suspendidosRes.value?.data?.data) {
        const suspendidos = Array.isArray(suspendidosRes.value.data.data) 
          ? suspendidosRes.value.data.data.map(e => ({ ...e, estado: 'suspendido' }))
          : [];
        todosUsuarios = [...todosUsuarios, ...suspendidos];
      }

      // Eliminar duplicados basándose en usuario_id para evitar que aparezcan alfabetizadores/docentes múltiples veces
      const usuariosSinDuplicados = [];
      const idsUnicos = new Set();

      todosUsuarios.forEach(usuario => {
        if (!idsUnicos.has(usuario.usuario_id)) {
          idsUnicos.add(usuario.usuario_id);
          usuariosSinDuplicados.push(usuario);
        }
      });

      // Ordenar por estrato (menor primero) y luego por fecha de registro
      usuariosSinDuplicados.sort((a, b) => {
        const estratoA = parseInt(a.estrato) || 999;
        const estratoB = parseInt(b.estrato) || 999;
        
        if (estratoA !== estratoB) {
          return estratoA - estratoB;
        }
        
        const fechaA = new Date(a.fecha_registro || 0);
        const fechaB = new Date(b.fecha_registro || 0);
        return fechaA - fechaB;
      });

      setUsuarios(usuariosSinDuplicados);
      
      // Calcular estadísticas con validación - separando estudiantes de docentes/alfabetizadores
      const usuariosValidos = Array.isArray(usuariosSinDuplicados) ? usuariosSinDuplicados.filter(e => e && e.estado) : [];
      
      // Solo estudiantes para las primeras 3 pestañas
      const soloEstudiantes = usuariosValidos.filter(e => e.rol === 'estudiante');
      const pendientes = soloEstudiantes.filter(e => e.estado === 'pendiente');
      const validados = soloEstudiantes.filter(e => e.estado === 'validado');
      const rechazados = soloEstudiantes.filter(e => e.estado === 'rechazado');
      const suspendidos = soloEstudiantes.filter(e => e.estado === 'suspendido');
      
      setStats({
        total: usuariosSinDuplicados.length,
        pendientes: pendientes.length,
        validados: validados.length,
        rechazados: rechazados.length,
        suspendidos: suspendidos.length
      });
      
      aplicarFiltroTab(tabValue, usuariosSinDuplicados);
    } catch (error) {
      console.error('Error al cargar usuarios:', error);
      setError('Error al cargar usuarios: ' + error.message);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    cargarUsuarios();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aplicarFiltroTab = (tabIndex, usuariosData = usuarios) => {
    let filtered = [];
    
    switch(tabIndex) {
      case 0: // Todos
        filtered = usuariosData;
        break;
      case 1: // Pendientes
        filtered = usuariosData.filter(u => u.estado === 'pendiente' || !u.estado || u.estado === '');
        break;
      case 2: // Validados
        filtered = usuariosData.filter(u => u.estado === 'validado');
        break;
      case 3: // Rechazados
        filtered = usuariosData.filter(u => u.estado === 'rechazado');
        break;
      case 4: // Suspendidos
        filtered = usuariosData.filter(u => u.estado === 'suspendido');
        break;
      default:
        filtered = usuariosData;
    }
    
    setFilteredUsuarios(filtered);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
    aplicarFiltroTab(newValue);
  };

  const handleSearch = (searchTerm) => {
    let baseUsuarios = usuarios;
    
    // Aplicar filtro de tab primero
    switch(tabValue) {
      case 1: // Pendientes
        baseUsuarios = usuarios.filter(u => u.estado === 'pendiente' || !u.estado || u.estado === '');
        break;
      case 2: // Validados
        baseUsuarios = usuarios.filter(u => u.estado === 'validado');
        break;
      case 3: // Rechazados
        baseUsuarios = usuarios.filter(u => u.estado === 'rechazado');
        break;
      case 4: // Suspendidos
        baseUsuarios = usuarios.filter(u => u.estado === 'suspendido');
        break;
      default:
        baseUsuarios = usuarios;
    }

    if (!searchTerm) {
      setFilteredUsuarios(baseUsuarios);
      return;
    }

    const filtered = baseUsuarios.filter(usuario => 
      usuario.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      usuario.apellidos?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      usuario.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      usuario.grado?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      usuario.jornada?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsuarios(filtered);
  };

  const handleFilter = (filters) => {
    let baseUsuarios = usuarios;
    
    // Aplicar filtro de tab primero
    switch(tabValue) {
      case 1: // Pendientes
        baseUsuarios = usuarios.filter(u => u.estado === 'pendiente' || !u.estado || u.estado === '');
        break;
      case 2: // Validados
        baseUsuarios = usuarios.filter(u => u.estado === 'validado');
        break;
      case 3: // Rechazados
        baseUsuarios = usuarios.filter(u => u.estado === 'rechazado');
        break;
      default:
        baseUsuarios = usuarios;
    }

    let filtered = baseUsuarios;

    Object.keys(filters).forEach(key => {
      const value = filters[key];
      if (value && value !== '') {
        filtered = filtered.filter(usuario => {
          switch(key) {
            case 'grado':
              return usuario.grado === value;
            case 'jornada':
              return usuario.jornada === value;
            case 'estrato':
              return usuario.estrato === parseInt(value);
            case 'estado':
              return usuario.estado === value;
            default:
              return true;
          }
        });
      }
    });

    setFilteredUsuarios(filtered);
  };

  const cambiarEstado = async (usuarioId, nuevoEstado) => {
    try {
      await ApiService.put(`/estudiantes/${usuarioId}/status`, { estado: nuevoEstado });
      setNotification({
        open: true,
        message: `Usuario ${nuevoEstado} exitosamente`,
        type: 'success'
      });
      cargarUsuarios(); // Recargar la lista
    } catch (error) {
      console.error('Error al cambiar estado:', error);
      setNotification({
        open: true,
        message: 'Error al cambiar el estado del usuario',
        type: 'error'
      });
    }
  };

  const eliminarUsuario = async (usuarioId) => {
    try {
      await ApiService.delete(`/estudiantes/${usuarioId}`);
      setNotification({
        open: true,
        message: 'Usuario eliminado exitosamente',
        type: 'success'
      });
      cargarUsuarios(); // Recargar la lista
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
      setNotification({
        open: true,
        message: 'Error al eliminar el usuario',
        type: 'error'
      });
    }
  };

  // Funciones para el modal de edición
  const abrirModalEdicion = async (usuario) => {
    console.clear();
    console.log('%c ==========================================', 'background: #222; color: #bada55; font-size: 20px');
    console.log('%c ABRIENDO MODAL DE EDICIÓN - VERSIÓN ACTUALIZADA', 'background: #222; color: #bada55; font-size: 16px');
    console.log('%c ==========================================', 'background: #222; color: #bada55; font-size: 20px');
    
    try {
      console.log('🔵 === INICIO abrirModalEdicion ===');
      console.log('👤 Usuario recibido:', usuario);
      console.log('🔑 usuario.usuario_id:', usuario.usuario_id);
      console.log('🔑 usuario.id:', usuario.id);
      console.log('👮 User logueado:', user);
      console.log('🎭 Rol del usuario logueado:', user?.rol);
      
      // Determinar el endpoint correcto según el rol del usuario logueado
      let endpoint;
      const userId = usuario.usuario_id || usuario.id;
      
      if (user?.rol === 'admin') {
        endpoint = `/admin/users/${userId}`;
      } else {
        endpoint = `/secretary/students/${userId}`;
      }
      
      console.log('🌐 Endpoint a llamar:', endpoint);
      
      // Obtener datos completos del usuario
      const response = await ApiService.get(endpoint);
      console.log('� Response completa:', response);
      console.log('📋 Response.data:', response.data);
      
      const userData = response.data;
      
      console.log('✅ Datos del usuario parseados:');
      console.log('  - Nombre:', userData.nombre);
      console.log('  - Apellidos:', userData.apellidos);
      console.log('  - Email:', userData.email);
      console.log('  - Matrícula:', userData.matricula);
      console.log('  - Rol:', userData.rol);
      console.log('  - Teléfono:', userData.telefono);
      console.log('  - Grado:', userData.grado);
      console.log('  - Jornada:', userData.jornada);
      console.log('  - Estrato:', userData.estrato);
      console.log('  - Fecha Nacimiento:', userData.fecha_nacimiento);
      console.log('  - Acudiente (objeto):', userData.acudiente);
      console.log('  - Acudiente Nombre:', userData.acudiente_nombre);
      
      setSelectedUser(userData);
      
      // Cargar TODOS los campos disponibles
      const formData = {
        nombre: userData.nombre || '',
        apellidos: userData.apellidos || '',
        email: userData.email || '',
        matricula: userData.matricula || '',
        rol: userData.rol || 'estudiante',
        password: '',
        grado: userData.grado || '',
        jornada: userData.jornada || 'mañana',
        estrato: userData.estrato || 2,
        telefono: userData.telefono || '',
        fecha_nacimiento: userData.fecha_nacimiento ? userData.fecha_nacimiento.split('T')[0] : '',
        // Campos del acudiente
        acudiente_nombre: userData.acudiente?.nombre || userData.acudiente_nombre || '',
        acudiente_apellidos: userData.acudiente?.apellidos || userData.acudiente_apellidos || '',
        acudiente_cedula: userData.acudiente?.cedula || userData.acudiente_cedula || '',
        acudiente_telefono: userData.acudiente?.telefono || userData.acudiente_telefono || '',
        acudiente_email: userData.acudiente?.email || userData.acudiente_email || ''
      };
      
      console.log('📝 Formulario a cargar:', formData);
      setEditForm(formData);
      setEditModalOpen(true);
      console.log('🔵 === FIN abrirModalEdicion ===');
    } catch (error) {
      console.error('❌ Error al obtener datos del usuario:', error);
      console.error('❌ Error completo:', error.response?.data || error.message);
      setNotification({
        open: true,
        message: 'Error al cargar los datos del usuario: ' + (error.response?.data?.message || error.message),
        type: 'error'
      });
    }
  };

  const cerrarModalEdicion = () => {
    setEditModalOpen(false);
    setSelectedUser(null);
    setEditForm({
      nombre: '',
      apellidos: '',
      email: '',
      matricula: '',
      rol: 'estudiante',
      password: '',
      grado: '',
      jornada: 'mañana',
      estrato: 2,
      telefono: '',
      fecha_nacimiento: '',
      acudiente_nombre: '',
      acudiente_apellidos: '',
      acudiente_cedula: '',
      acudiente_telefono: '',
      acudiente_email: ''
    });
  };

  const handleEditFormChange = (field, value) => {
    setEditForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const guardarCambios = async () => {
    try {
      let endpoint;
      
      if (user?.rol === 'admin') {
        // Para admin usar la ruta de usuarios
        endpoint = `/admin/users/${selectedUser.usuario_id || selectedUser.id}`;
      } else {
        // Para secretary usar la ruta de estudiantes
        endpoint = `/secretary/students/${selectedUser.usuario_id || selectedUser.id}`;
      }
      
      await ApiService.put(endpoint, editForm);
      setNotification({
        open: true,
        message: 'Usuario actualizado exitosamente',
        type: 'success'
      });
      cerrarModalEdicion();
      cargarUsuarios(); // Recargar la lista
    } catch (error) {
      console.error('Error al actualizar usuario:', error);
      setNotification({
        open: true,
        message: 'Error al actualizar el usuario',
        type: 'error'
      });
    }
  };

  const getEstadoChip = (estado) => {
    if (!estado || estado === '' || estado === 'pendiente') {
      return <Chip label="Pendiente" color="warning" size="small" />;
    }
    if (estado === 'validado') {
      return <Chip label="Validado" color="success" size="small" />;
    }
    if (estado === 'rechazado') {
      return <Chip label="Rechazado" color="error" size="small" />;
    }
    return <Chip label={estado} color="default" size="small" />;
  };

  const getAccionesSegunEstado = (usuario) => {
    const estado = usuario.estado;
    
    if (!estado || estado === '' || estado === 'pendiente') {
      // Usuario pendiente
      return (
        <>
          <Tooltip title="Aprobar">
            <IconButton
              color="success"
              onClick={() => cambiarEstado(usuario.id, 'validado')}
              size="small"
            >
              <CheckIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Rechazar">
            <IconButton
              color="error"
              onClick={() => cambiarEstado(usuario.id, 'rechazado')}
              size="small"
            >
              <RejectIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Editar">
            <IconButton 
              color="primary" 
              size="small"
              onClick={() => abrirModalEdicion(usuario)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
        </>
      );
    } else if (estado === 'validado') {
      // Usuario validado
      return (
        <>
          <Tooltip title="Editar">
            <IconButton 
              color="primary" 
              size="small"
              onClick={() => abrirModalEdicion(usuario)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Rechazar">
            <IconButton
              color="error"
              onClick={() => cambiarEstado(usuario.id, 'rechazado')}
              size="small"
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </>
      );
    } else if (estado === 'rechazado') {
      // Usuario rechazado
      return (
        <>
          <Tooltip title="Restaurar (marcar como pendiente)">
            <IconButton
              color="primary"
              onClick={() => cambiarEstado(usuario.id, 'pendiente')}
              size="small"
            >
              <RestoreIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Editar">
            <IconButton 
              color="primary" 
              size="small"
              onClick={() => abrirModalEdicion(usuario)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar permanentemente">
            <IconButton
              color="error"
              onClick={() => eliminarUsuario(usuario.id)}
              size="small"
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </>
      );
    }
  };

  if (loading) return <Typography>Cargando usuarios...</Typography>;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <MainCard title="Gestión de Usuarios">
      <Box sx={{ width: '100%' }}>
        {/* Tabs para filtrar por estado */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={handleTabChange} aria-label="Filtros de usuarios">
            <Tab 
              label={
                <Badge badgeContent={stats.total} color="primary">
                  Todos
                </Badge>
              } 
            />
            <Tab 
              label={
                <Badge badgeContent={stats.pendientes} color="warning">
                  Pendientes
                </Badge>
              } 
            />
            <Tab 
              label={
                <Badge badgeContent={stats.validados} color="success">
                  Validados
                </Badge>
              } 
            />
            <Tab 
              label={
                <Badge badgeContent={stats.rechazados} color="error">
                  Rechazados
                </Badge>
              } 
            />
            <Tab 
              label={
                <Badge badgeContent={stats.suspendidos} color="warning">
                  Suspendidos
                </Badge>
              } 
            />
          </Tabs>
        </Box>

        {/* Buscador Universal */}
        <UniversalSearch
          onSearch={handleSearch}
          onFilter={handleFilter}
          placeholder="Buscar usuarios por nombre, email, grado..."
          filters={{
            grado: true,
            jornada: true,
            estrato: true,
            estado: tabValue === 0 // Solo mostrar filtro de estado en "Todos"
          }}
        />

        {/* Tabla de usuarios */}
        <TableContainer component={Paper}>
          <Table sx={{ minWidth: 650 }}>
            <TableHead>
              <TableRow>
                <TableCell>Nombre Completo</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Grado</TableCell>
                <TableCell>Jornada</TableCell>
                <TableCell>Estrato</TableCell>
                <TableCell>Estado</TableCell>
                {tabValue === 2 && <TableCell>QR</TableCell>}
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredUsuarios.map((usuario) => (
                <TableRow key={usuario.id} hover>
                  <TableCell>
                    <Typography variant="body1" fontWeight="medium">
                      {usuario.nombre} {usuario.apellidos}
                    </Typography>
                  </TableCell>
                  <TableCell>{usuario.email || 'Sin email'}</TableCell>
                  <TableCell>{usuario.grado || 'No especificado'}</TableCell>
                  <TableCell>
                    <Chip 
                      label={usuario.jornada || 'No especificada'} 
                      size="small" 
                      color="primary" 
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{usuario.estrato || 'N/A'}</TableCell>
                  <TableCell>
                    {getEstadoChip(usuario.estado)}
                  </TableCell>
                  {tabValue === 2 && (
                    <TableCell>
                      {usuario.codigo_qr ? (
                        <Chip 
                          label="Generado" 
                          color="success" 
                          size="small"
                          variant="outlined"
                        />
                      ) : (
                        <Chip 
                          label="Pendiente" 
                          color="warning" 
                          size="small"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                  )}
                  <TableCell align="center">
                    {getAccionesSegunEstado(usuario)}
                  </TableCell>
                </TableRow>
              ))}
              {filteredUsuarios.length === 0 && (
                <TableRow>
                  <TableCell colSpan={tabValue === 2 ? 8 : 7} align="center">
                    <Typography variant="body1" color="text.secondary" sx={{ py: 3 }}>
                      No hay usuarios en esta categoría
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Snackbar
          open={notification.open}
          autoHideDuration={6000}
          onClose={() => setNotification({ ...notification, open: false })}
        >
          <Alert 
            onClose={() => setNotification({ ...notification, open: false })} 
            severity={notification.type}
          >
            {notification.message}
          </Alert>
        </Snackbar>

        {/* Modal de Edición */}
        <Dialog 
          key={selectedUser?.id || 'new'} 
          open={editModalOpen} 
          onClose={cerrarModalEdicion}
          maxWidth="lg"
          fullWidth
          PaperProps={{
            sx: {
              maxHeight: '90vh',
              height: 'auto'
            }
          }}
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">
                Editar Usuario: {selectedUser?.nombre} {selectedUser?.apellidos}
              </Typography>
              <IconButton onClick={cerrarModalEdicion} size="small">
                <CloseIcon />
              </IconButton>
            </Box>
          </DialogTitle>
          
          <DialogContent dividers sx={{ overflowY: 'auto' }}>
            <Box component="form" sx={{ mt: 2 }}>
              {/* DEBUG: Verificar valores del formulario */}
              {console.log('🎨 RENDERIZANDO MODAL - editForm:', editForm)}
              {console.log('🎨 MODAL - selectedUser:', selectedUser)}
              
              <Alert severity="info" sx={{ mb: 2 }}>
                ℹ️ Puedes dejar campos vacíos - Solo se actualizarán los campos que tengan valor. Desplázate hacia abajo para ver todos los campos.
              </Alert>
              
              {/* DEBUG VISIBLE */}
              <Alert severity="warning" sx={{ mb: 2 }}>
                🔍 DEBUG: Email={editForm.email} | Matricula={editForm.matricula} | Rol={editForm.rol}
              </Alert>
              
              <Typography variant="h6" gutterBottom color="primary">
                📧 Información de la Cuenta
              </Typography>
              
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={editForm.email || ''}
                    onChange={(e) => handleEditFormChange('email', e.target.value)}
                    helperText="Email para iniciar sesión"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Matrícula"
                    value={editForm.matricula || ''}
                    onChange={(e) => handleEditFormChange('matricula', e.target.value)}
                    helperText="Código único del estudiante"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Rol</InputLabel>
                    <Select
                      value={editForm.rol || 'estudiante'}
                      label="Rol"
                      onChange={(e) => handleEditFormChange('rol', e.target.value)}
                    >
                      <MenuItem value="estudiante">Estudiante</MenuItem>
                      <MenuItem value="docente">Docente</MenuItem>
                      <MenuItem value="alfabetizador">Alfabetizador</MenuItem>
                      <MenuItem value="secretaria">Secretaria</MenuItem>
                      <MenuItem value="coordinador_convivencia">Coordinador de Convivencia</MenuItem>
                      <MenuItem value="admin">Administrador</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Nueva Contraseña"
                    type="password"
                    value={editForm.password || ''}
                    onChange={(e) => handleEditFormChange('password', e.target.value)}
                    helperText="Dejar vacío para no cambiar"
                  />
                </Grid>
              </Grid>
              
              <Typography variant="h6" gutterBottom color="primary">
                 Información Personal
              </Typography>
              
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Nombre"
                    value={editForm.nombre || ''}
                    onChange={(e) => handleEditFormChange('nombre', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Apellidos"
                    value={editForm.apellidos || ''}
                    onChange={(e) => handleEditFormChange('apellidos', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Teléfono"
                    value={editForm.telefono || ''}
                    onChange={(e) => handleEditFormChange('telefono', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Fecha de Nacimiento"
                    type="date"
                    value={editForm.fecha_nacimiento || ''}
                    onChange={(e) => handleEditFormChange('fecha_nacimiento', e.target.value)}
                    InputLabelProps={{
                      shrink: true,
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth>
                    <InputLabel>Grado</InputLabel>
                    <Select
                      value={editForm.grado || ''}
                      label="Grado"
                      onChange={(e) => handleEditFormChange('grado', e.target.value)}
                    >
                      <MenuItem value="">Sin grado</MenuItem>
                      {GRADOS.map((grado) => (
                        <MenuItem key={grado} value={grado}>
                          {grado}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <FormControl fullWidth>
                    <InputLabel>Jornada</InputLabel>
                    <Select
                      value={editForm.jornada || 'mañana'}
                      label="Jornada"
                      onChange={(e) => handleEditFormChange('jornada', e.target.value)}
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
                      value={editForm.estrato || 2}
                      label="Estrato"
                      onChange={(e) => handleEditFormChange('estrato', e.target.value)}
                    >
                      <MenuItem value={1}>1</MenuItem>
                      <MenuItem value={2}>2</MenuItem>
                      <MenuItem value={3}>3</MenuItem>
                      <MenuItem value={4}>4</MenuItem>
                      <MenuItem value={5}>5</MenuItem>
                      <MenuItem value={6}>6</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <Typography variant="h6" gutterBottom color="primary" sx={{ mt: 2 }}>
                👨‍👩‍👧 Información del Acudiente (Opcional)
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Nombre del Acudiente"
                    value={editForm.acudiente_nombre || ''}
                    onChange={(e) => handleEditFormChange('acudiente_nombre', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Apellidos del Acudiente"
                    value={editForm.acudiente_apellidos || ''}
                    onChange={(e) => handleEditFormChange('acudiente_apellidos', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Cédula del Acudiente"
                    value={editForm.acudiente_cedula || ''}
                    onChange={(e) => handleEditFormChange('acudiente_cedula', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Teléfono del Acudiente"
                    value={editForm.acudiente_telefono || ''}
                    onChange={(e) => handleEditFormChange('acudiente_telefono', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField
                    fullWidth
                    label="Email del Acudiente"
                    type="email"
                    value={editForm.acudiente_email || ''}
                    onChange={(e) => handleEditFormChange('acudiente_email', e.target.value)}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={cerrarModalEdicion} color="inherit">
              Cancelar
            </Button>
            <Button 
              onClick={guardarCambios} 
              variant="contained" 
              color="primary"
            >
              Guardar Cambios
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </MainCard>
  );
};

export default GestionUsuariosUnificada;
