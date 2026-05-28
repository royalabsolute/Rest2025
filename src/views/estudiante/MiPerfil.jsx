import { useState, useEffect, useCallback } from 'react';
import { 
  Box, 
  Grid, 
  Typography, 
  TextField, 
  Button, 
  Avatar, 
  Alert,
  Chip,
  Paper,
  CircularProgress
} from '@mui/material';
import {
  Save as SaveIcon,
  Edit as EditIcon,
  Person as PersonIcon,
  School as SchoolIcon
} from '@mui/icons-material';

import { useAuth } from 'hooks/useAuth';
import ApiService from 'services/ApiService';
import { getProfilePhotoUrl } from 'utils/imageUtils';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from 'contexts/NotificationContext';
import GRADOS from 'config/grados';

const MiPerfil = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError } = useNotification();
  const { user } = useAuth();
  
  const [profileData, setProfileData] = useState({
    nombre: '',
    apellidos: '',
    matricula: '',
    email: '',
    telefono: '',
    grado: '',
    jornada: '',
    estrato: '',
    fecha_nacimiento: '',
    foto_perfil: ''
  });

  const [editableData, setEditableData] = useState({
    nombre: '',
    apellidos: '',
    email: '',
    telefono: '',
    grado: '',
    jornada: '',
    estrato: '',
    fecha_nacimiento: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  // ❌ ELIMINADO: Estados locales de error/success - Ahora se usan notificaciones de isla dinámica
  // const [error, setError] = useState('');
  // const [success, setSuccess] = useState('');
  const [editMode, setEditMode] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      console.log('[MiPerfil] Iniciando carga de perfil...');
      console.log('[MiPerfil] Usuario actual:', user);
      
      const response = await ApiService.get('/students/my-profile');
      
      console.log('[MiPerfil] Respuesta completa del servidor:', response);
      console.log('[MiPerfil] Status de respuesta:', response?.status);
      console.log('[MiPerfil] Datos recibidos:', response?.data);
      console.log('[MiPerfil] Mensaje:', response?.message);

      if (response.status === 'SUCCESS') {
        const profile = response.data;
        setProfileData({
          nombre: profile.nombre || 'No registrado',
          apellidos: profile.apellidos || '',
          matricula: profile.matricula || user?.matricula || 'No asignada',
          email: profile.email || user?.email || 'No registrado',
          telefono: profile.telefono || '',
          grado: profile.grado || 'No asignado',
          jornada: profile.jornada && profile.jornada.trim() !== '' ? profile.jornada : 'No asignada',
          estrato: profile.estrato || 'No asignado',
          fecha_nacimiento: profile.fecha_nacimiento || '',
          foto_perfil: profile.foto_perfil || ''
        });

        setEditableData({
          nombre: profile.nombre || '',
          apellidos: profile.apellidos || '',
          email: profile.email || user?.email || '',
          telefono: profile.telefono || '',
          grado: profile.grado || '',
          jornada: profile.jornada && profile.jornada.trim() !== '' ? profile.jornada : '',
          estrato: profile.estrato || '',
          fecha_nacimiento: profile.fecha_nacimiento ? profile.fecha_nacimiento.split('T')[0] : ''
        });
      } else if (response.status === 'ERROR' && response.message?.includes('no encontrado')) {
        // Usuario no tiene perfil de estudiante creado
        showError('Tu perfil de estudiante no ha sido creado aún. Por favor contacta a la secretaría.');
        setProfileData({
          nombre: user?.nombre || 'Usuario',
          apellidos: user?.apellidos || '',
          matricula: user?.matricula || 'No asignada',
          email: user?.email || 'No registrado',
          telefono: '',
          grado: 'No asignado',
          jornada: 'No asignada',
          estrato: 'No asignado',
          fecha_nacimiento: '',
          foto_perfil: ''
        });
        setEditableData({
          nombre: user?.nombre || '',
          apellidos: user?.apellidos || '',
          email: user?.email || '',
          telefono: '',
          grado: '',
          jornada: '',
          estrato: '',
          fecha_nacimiento: ''
        });
      } else {
        console.log('[MiPerfil] Respuesta no exitosa del servidor');
        console.log('[MiPerfil] Status recibido:', response?.status);
        console.log('[MiPerfil] Mensaje de error:', response?.message);
        showError('No se pudo cargar la información del perfil');
      }
    } catch (error) {
      console.error('🚨 [MiPerfil] Error completo:', error);
      console.error('🚨 [MiPerfil] Error message:', error.message);
      console.error('🚨 [MiPerfil] Error stack:', error.stack);
      if (error.response) {
        console.error('🚨 [MiPerfil] Response error:', error.response);
        console.error('🚨 [MiPerfil] Response status:', error.response.status);
        console.error('🚨 [MiPerfil] Response data:', error.response.data);
      }
      showError('Error cargando la información del perfil');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);



  const handleInputChange = (field, value) => {
    setEditableData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      // setError('') //  Ya no se usa;
      // setSuccess('') //  Ya no se usa;

      // Validar campos requeridos
      if (!editableData.nombre || !editableData.apellidos) {
        showError('El nombre y apellidos son obligatorios');
        setSaving(false);
        return;
      }

      if (!editableData.grado) {
        showError('Debes seleccionar un grado');
        setSaving(false);
        return;
      }

      if (!editableData.jornada) {
        showError('Debes seleccionar una jornada');
        setSaving(false);
        return;
      }

      const updateData = {
        nombre: editableData.nombre.trim(),
        apellidos: editableData.apellidos.trim(),
        email: editableData.email?.trim() || '',
        telefono: editableData.telefono?.trim() || '',
        grado: editableData.grado,
        jornada: editableData.jornada,
        estrato: editableData.estrato ? parseInt(editableData.estrato) : null,
        fecha_nacimiento: editableData.fecha_nacimiento || null
      };

      console.log('[MiPerfil] Datos a enviar:', updateData);

      const response = await ApiService.put('/students/my-profile', updateData);
      
      console.log('[MiPerfil] Update Profile Response:', response);

      if (response.status === 'SUCCESS') {
        setProfileData(prev => ({
          ...prev,
          ...updateData
        }));
        showSuccess('Perfil actualizado correctamente');
        setEditMode(false);
      } else {
        setError(response.message || 'Error al actualizar el perfil');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      showError('Error al guardar los cambios');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditableData({
      nombre: profileData.nombre,
      apellidos: profileData.apellidos,
      email: profileData.email,
      telefono: profileData.telefono,
      grado: profileData.grado,
      jornada: profileData.jornada === 'No asignada' ? '' : profileData.jornada,
      estrato: profileData.estrato === 'No asignado' ? '' : profileData.estrato,
      fecha_nacimiento: profileData.fecha_nacimiento ? profileData.fecha_nacimiento.split('T')[0] : '',
      direccion: profileData.direccion
    });
    setEditMode(false);
    // setError('') //  Ya no se usa;
    // setSuccess('') //  Ya no se usa;
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      showError('Solo se permiten archivos de imagen');
      return;
    }

    // Validar tamaño (máx 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showError('La imagen no debe superar los 5MB');
      return;
    }

    try {
      setUploadingPhoto(true);
      // setError('') //  Ya no se usa;
      // setSuccess('') //  Ya no se usa;

      const formData = new FormData();
      formData.append('foto_perfil', file);

      const response = await ApiService.post('/students/upload-photo', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.status === 'SUCCESS') {
        const newFilename = response.data.filename;
        
        // Actualizar inmediatamente el estado con el nombre del archivo
        setProfileData(prev => ({
          ...prev,
          foto_perfil: newFilename
        }));
        
        showSuccess('Foto de perfil actualizada correctamente');
        
        // Forzar recarga del perfil después de un momento
        setTimeout(() => {
          loadProfile();
        }, 500);
      } else {
        setError(response.message || 'Error al subir la foto');
      }
    } catch (error) {
      console.error('Error uploading photo:', error);
      showError('Error al subir la foto de perfil');
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Cargando mi perfil...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header Minimalista */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 3,
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            borderColor: 'rgba(74, 144, 226, 0.3)'
          }
        }}
      >
        <Grid container spacing={3} alignItems="center">
          <Grid item>
            <Box position="relative">
              <Avatar 
                src={getProfilePhotoUrl(profileData.foto_perfil)}
                sx={{ 
                  width: { xs: 80, md: 100 }, 
                  height: { xs: 80, md: 100 }, 
                  bgcolor: '#E3F2FD', 
                  color: '#4A90E2',
                  fontSize: '2.5rem',
                  cursor: 'pointer',
                  border: '2px solid',
                  borderColor: 'divider',
                  transition: 'all 0.3s ease',
                  '&:hover': { 
                    transform: 'scale(1.05)',
                    borderColor: '#4A90E2',
                    boxShadow: '0 4px 12px rgba(74, 144, 226, 0.2)'
                  }
                }}
                onClick={() => document.getElementById('photo-upload-input').click()}
              >
                {!profileData.foto_perfil && `${profileData.nombre?.charAt(0) || ''}${profileData.apellidos?.charAt(0) || ''}`}
              </Avatar>
              <input
                id="photo-upload-input"
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handlePhotoUpload}
              />
              {uploadingPhoto && (
                <CircularProgress 
                  size={24} 
                  sx={{ 
                    position: 'absolute', 
                    top: '50%', 
                    left: '50%', 
                    marginTop: '-12px', 
                    marginLeft: '-12px',
                    color: '#4A90E2'
                  }} 
                />
              )}
            </Box>
          </Grid>
          <Grid item xs>
            <Typography variant="h4" fontWeight="600" color="text.primary" gutterBottom>
              Mi Perfil
            </Typography>
            <Typography variant="h6" color="text.secondary">
              {profileData.nombre} {profileData.apellidos}
            </Typography>
            <Typography variant="body2" color="text.disabled" sx={{ mt: 0.5 }}>
              Matrícula: {profileData.matricula}
            </Typography>
            <Typography variant="caption" color="text.disabled" sx={{ mt: 1, display: 'block' }}>
              Haz clic en tu foto para cambiarla
            </Typography>
          </Grid>
        </Grid>
      </Paper>

      {/* ❌ ELIMINADO: Alertas locales - Ahora todas las notificaciones salen de la isla dinámica */}

      <Grid container spacing={3}>
        {/* Información Personal */}
        <Grid item xs={12} md={8}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
              }
            }}
          >
            <Typography 
              variant="h5" 
              fontWeight="600" 
              color="text.primary" 
              mb={3}
              sx={{ 
                display: 'flex', 
                alignItems: 'center',
                gap: 1.5
              }}
            >
              <PersonIcon sx={{ color: '#4A90E2', fontSize: 28 }} />
              Información Personal
            </Typography>
            
            <Grid container spacing={3}>
              {/* Nombre - EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Nombre
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    variant="outlined"
                    value={editableData.nombre}
                    onChange={(e) => handleInputChange('nombre', e.target.value)}
                    placeholder="Ingresa tu nombre"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <Typography 
                    variant="h6" 
                    fontWeight="600" 
                    color="text.primary"
                    sx={{ 
                      p: 1.5,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2
                    }}
                  >
                    {profileData.nombre}
                  </Typography>
                )}
              </Grid>

              {/* Apellidos - EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Apellidos
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    variant="outlined"
                    value={editableData.apellidos}
                    onChange={(e) => handleInputChange('apellidos', e.target.value)}
                    placeholder="Ingresa tus apellidos"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <Typography 
                    variant="h6" 
                    fontWeight="600" 
                    color="text.primary"
                    sx={{ 
                      p: 1.5,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2
                    }}
                  >
                    {profileData.apellidos}
                  </Typography>
                )}
              </Grid>

              {/* Matrícula - NO EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Matrícula
                </Typography>
                <Box 
                  sx={{ 
                    p: 1.5,
                    bgcolor: '#E3F2FD',
                    border: '1px solid',
                    borderColor: '#4A90E2',
                    borderRadius: 2,
                    display: 'inline-block'
                  }}
                >
                  <Typography variant="h6" fontWeight="700" color="#4A90E2">
                    {profileData.matricula}
                  </Typography>
                </Box>
              </Grid>

              {/* Email - EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Email
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    variant="outlined"
                    type="email"
                    value={editableData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    placeholder="Ingresa tu email"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <Typography 
                    variant="h6" 
                    fontWeight="600" 
                    color="text.primary"
                    sx={{ 
                      p: 1.5,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2
                    }}
                  >
                    {profileData.email}
                  </Typography>
                )}
              </Grid>

              {/* Teléfono - EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Teléfono
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    variant="outlined"
                    value={editableData.telefono}
                    onChange={(e) => handleInputChange('telefono', e.target.value)}
                    placeholder="Ingresa tu número de teléfono"
                    inputProps={{
                      maxLength: 15
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <Typography 
                    variant="h6" 
                    fontWeight="600" 
                    color="text.primary"
                    sx={{ 
                      p: 1.5,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2
                    }}
                  >
                    {profileData.telefono || 'No registrado'}
                  </Typography>
                )}
              </Grid>

              {/* Fecha de Nacimiento - EDITABLE */}
              <Grid item xs={12} sm={6}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Fecha de Nacimiento
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    type="date"
                    variant="outlined"
                    value={editableData.fecha_nacimiento}
                    onChange={(e) => handleInputChange('fecha_nacimiento', e.target.value)}
                    InputLabelProps={{
                      shrink: true,
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  />
                ) : (
                  <Typography 
                    variant="h6" 
                    fontWeight="600" 
                    color="text.primary"
                    sx={{ 
                      p: 1.5,
                      bgcolor: '#f8f9fa',
                      borderRadius: 2
                    }}
                  >
                    {profileData.fecha_nacimiento ? 
                      new Date(profileData.fecha_nacimiento).toLocaleDateString('es-ES') : 
                      'No registrada'}
                  </Typography>
                )}
              </Grid>

              {/* Botones de acción */}
              <Grid item xs={12}>
                <Box display="flex" gap={2} mt={3}>
                  {!editMode ? (
                    <Button
                      variant="contained"
                      startIcon={<EditIcon />}
                      onClick={() => setEditMode(true)}
                      sx={{
                        bgcolor: '#4A90E2',
                        color: 'white',
                        px: 3,
                        py: 1.5,
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 600,
                        boxShadow: '0 2px 8px rgba(74, 144, 226, 0.25)',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        '&:hover': {
                          bgcolor: '#3A7BC8',
                          boxShadow: '0 4px 12px rgba(74, 144, 226, 0.35)',
                          transform: 'translateY(-2px)'
                        }
                      }}
                    >
                      Editar Información
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="contained"
                        startIcon={<SaveIcon />}
                        onClick={handleSave}
                        disabled={saving}
                        sx={{
                          bgcolor: '#4caf50',
                          color: 'white',
                          px: 3,
                          py: 1.5,
                          borderRadius: 2,
                          textTransform: 'none',
                          fontWeight: 600,
                          boxShadow: '0 2px 8px rgba(76, 175, 80, 0.25)',
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          '&:hover': {
                            bgcolor: '#45a049',
                            boxShadow: '0 4px 12px rgba(76, 175, 80, 0.35)',
                            transform: 'translateY(-2px)'
                          },
                          '&:disabled': {
                            bgcolor: '#ccc',
                            color: '#999'
                          }
                        }}
                      >
                        {saving ? 'Guardando...' : 'Guardar Cambios'}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={handleCancel}
                        disabled={saving}
                        sx={{
                          borderColor: 'divider',
                          color: 'text.secondary',
                          px: 3,
                          py: 1.5,
                          borderRadius: 2,
                          textTransform: 'none',
                          fontWeight: 600,
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          '&:hover': {
                            borderColor: '#4A90E2',
                            bgcolor: '#f8f9fa',
                            transform: 'translateY(-2px)'
                          },
                          '&:disabled': {
                            borderColor: '#eee',
                            color: '#ccc'
                          }
                        }}
                      >
                        Cancelar
                      </Button>
                    </>
                  )}
                </Box>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        {/* Información Académica */}
        <Grid item xs={12} md={4}>
          <Paper 
            elevation={0} 
            sx={{ 
              p: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              height: 'fit-content',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              '&:hover': {
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)'
              }
            }}
          >
            <Typography 
              variant="h5" 
              fontWeight="600" 
              color="text.primary" 
              mb={3}
              sx={{ 
                display: 'flex', 
                alignItems: 'center',
                gap: 1.5
              }}
            >
              <SchoolIcon sx={{ color: '#4A90E2', fontSize: 28 }} />
              Información Académica
            </Typography>
            
            <Grid container spacing={3}>
              {/* Grado - EDITABLE */}
              <Grid item xs={12}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Grado
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    select
                    variant="outlined"
                    value={editableData.grado}
                    onChange={(e) => handleInputChange('grado', e.target.value)}
                    SelectProps={{
                      native: true,
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  >
                    <option value="">Seleccionar grado</option>
                    {GRADOS.map(grado => (
                      <option key={grado} value={grado}>{grado}</option>
                    ))}
                  </TextField>
                ) : (
                  <Box 
                    sx={{ 
                      p: 2,
                      bgcolor: profileData.grado === 'No asignado' ? '#f5f5f5' : '#E3F2FD',
                      border: '1px solid',
                      borderColor: profileData.grado === 'No asignado' ? '#e0e0e0' : '#4A90E2',
                      borderRadius: 2,
                      textAlign: 'center'
                    }}
                  >
                    <Typography 
                      variant="h5" 
                      fontWeight="700" 
                      color={profileData.grado === 'No asignado' ? 'text.secondary' : '#4A90E2'}
                    >
                      {profileData.grado}
                    </Typography>
                  </Box>
                )}
              </Grid>

              {/* Jornada - EDITABLE */}
              <Grid item xs={12}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Jornada
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    select
                    variant="outlined"
                    value={editableData.jornada}
                    onChange={(e) => handleInputChange('jornada', e.target.value)}
                    SelectProps={{
                      native: true,
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  >
                    <option value="">Seleccionar jornada</option>
                    <option value="Mañana">Mañana</option>
                    <option value="Tarde">Tarde</option>
                  </TextField>
                ) : (
                  <Chip 
                    label={profileData.jornada || 'No asignada'} 
                    sx={{
                      bgcolor: profileData.jornada && profileData.jornada !== 'No asignada' ? '#E3F2FD' : '#f5f5f5',
                      color: profileData.jornada && profileData.jornada !== 'No asignada' ? '#4A90E2' : 'text.secondary',
                      border: '1px solid',
                      borderColor: profileData.jornada && profileData.jornada !== 'No asignada' ? '#4A90E2' : '#e0e0e0',
                      fontWeight: 600,
                      px: 1,
                      height: 36,
                      fontSize: '0.95rem',
                      textTransform: 'capitalize'
                    }}
                  />
                )}
              </Grid>

              {/* Estrato - EDITABLE */}
              <Grid item xs={12}>
                <Typography 
                  variant="body2" 
                  color="text.secondary" 
                  mb={1}
                  fontWeight="500"
                >
                  Estrato Socioeconómico
                </Typography>
                {editMode ? (
                  <TextField
                    fullWidth
                    select
                    variant="outlined"
                    value={editableData.estrato}
                    onChange={(e) => handleInputChange('estrato', e.target.value)}
                    SelectProps={{
                      native: true,
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        },
                        '&.Mui-focused': {
                          bgcolor: 'background.paper',
                          '& fieldset': {
                            borderColor: '#4A90E2',
                            borderWidth: 2
                          }
                        }
                      }
                    }}
                  >
                    <option value="">Seleccionar estrato</option>
                    <option value="1">Estrato 1</option>
                    <option value="2">Estrato 2</option>
                    <option value="3">Estrato 3</option>
                    <option value="4">Estrato 4</option>
                    <option value="5">Estrato 5</option>
                    <option value="6">Estrato 6</option>
                  </TextField>
                ) : (
                  <Box 
                    display="flex" 
                    alignItems="center"
                    sx={{
                      p: 1.5,
                      bgcolor: profileData.estrato === 'No asignado' ? '#f5f5f5' : '#E8F5E9',
                      border: '1px solid',
                      borderColor: profileData.estrato === 'No asignado' ? '#e0e0e0' : '#4caf50',
                      borderRadius: 2
                    }}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        bgcolor: profileData.estrato === 'No asignado' ? '#bdbdbd' : '#4caf50',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        fontWeight: 'bold',
                        mr: 2
                      }}
                    >
                      {profileData.estrato !== 'No asignado' ? profileData.estrato : '?'}
                    </Box>
                    <Typography 
                      variant="h6" 
                      fontWeight="600" 
                      color={profileData.estrato === 'No asignado' ? 'text.secondary' : 'text.primary'}
                    >
                      {profileData.estrato === 'No asignado' ? 'No asignado' : `Estrato ${profileData.estrato}`}
                    </Typography>
                  </Box>
                )}
              </Grid>
            </Grid>
          </Paper>

          {/* Nota informativa */}
          <Alert 
            severity="info" 
            sx={{ 
              mt: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: '#4A90E2',
              bgcolor: '#E3F2FD',
              '& .MuiAlert-icon': {
                color: '#4A90E2'
              }
            }}
          >
            <Typography variant="body2" color="text.secondary">
              <strong>Nota:</strong> Puedes editar todos tus datos personales y académicos excepto tu matrícula. 
              Los cambios se guardan inmediatamente.
            </Typography>
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
};

export default MiPerfil;