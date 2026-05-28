import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  Typography, 
  Grid, 
  Card, 
  CardContent,
  CircularProgress,
  Alert,
  Avatar,
  IconButton,
  Tooltip,
  Button,
  Divider
} from '@mui/material';
import { 
  Person as PersonIcon,
  QrCode as QrCodeIcon,
  Assignment as AssignmentIcon,
  CalendarMonth as CalendarMonthIcon,
  TrendingUp as TrendingUpIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
  School as SchoolIcon,
  Schedule as ScheduleIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  ArrowForward as ArrowForwardIcon,
  RocketLaunch as RocketLaunchIcon
} from '@mui/icons-material';

import { useAuth } from 'hooks/useAuth';
import ApiService from 'services/ApiService';
import { getProfilePhotoUrl } from 'utils/imageUtils';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from 'contexts/NotificationContext';

const EstudianteDashboard = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentData, setStudentData] = useState({
    nombre: 'Estudiante',
    apellidos: '',
    grado: 'N/A',
    jornada: 'N/A',
    matricula: 'N/A',
    telefono: '',
    email: '',
    foto_perfil: ''
  });

  const [dashboardStats, setDashboardStats] = useState({
    asistenciasEstesMes: 0,
    totalAsistencias: 0,
    porcentajeAsistencia: 0,
    faltasEstesMes: 0,
    justificacionesPendientes: 0,
    justificacionesAprobadas: 0
  });

  // Datos del gráfico simplificados (no usado por ahora)
  // const attendanceChart = {
  //   present: dashboardStats.totalAsistencias,
  //   absent: dashboardStats.faltasEstesMes,
  //   justified: dashboardStats.justificacionesAprobadas
  // };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Cargar perfil del estudiante
      const profileResponse = await ApiService.get('/students/my-profile');
      if (profileResponse.status === 'SUCCESS') {
        const profile = profileResponse.data;
        setStudentData({
          nombre: profile.nombre || 'Estudiante',
          apellidos: profile.apellidos || '',
          grado: profile.grado || 'N/A',
          jornada: profile.jornada || 'N/A',
          matricula: profile.matricula || 'N/A',
          telefono: profile.telefono || '',
          email: profile.email || user?.email || '',
          foto_perfil: profile.foto_perfil || ''
        });
      }

      // Cargar estadísticas de asistencia
      const attendanceResponse = await ApiService.get('/students/my-attendance');
      if (attendanceResponse.status === 'SUCCESS') {
        const attendance = attendanceResponse.data || [];
        
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        
        const thisMonthAttendance = attendance.filter(record => {
          const recordDate = new Date(record.fecha);
          return recordDate.getMonth() === currentMonth && recordDate.getFullYear() === currentYear;
        });
        
        const presentThisMonth = thisMonthAttendance.filter(record => record.presente).length;
        const absentThisMonth = thisMonthAttendance.filter(record => !record.presente && !record.justificada).length;
        const _justifiedThisMonth = thisMonthAttendance.filter(record => record.justificada).length;
        
        const totalPresent = attendance.filter(record => record.presente).length;
        const _totalAbsent = attendance.filter(record => !record.presente && !record.justificada).length;
        const totalJustified = attendance.filter(record => record.justificada).length;
        const totalRecords = attendance.length;
        const percentage = totalRecords > 0 ? ((totalPresent / totalRecords) * 100).toFixed(1) : 0;
        
        setDashboardStats({
          asistenciasEstesMes: presentThisMonth,
          totalAsistencias: totalPresent,
          porcentajeAsistencia: parseFloat(percentage),
          faltasEstesMes: absentThisMonth,
          justificacionesPendientes: 0, // Se actualizará cuando esté disponible la API
          justificacionesAprobadas: totalJustified
        });

        // Actualizar gráfico (comentado temporalmente)
        // setAttendanceChart(prev => ({
        //   ...prev,
        //   series: [totalPresent, totalAbsent, totalJustified]
        // }));
      }

    } catch {
      showError('Error cargando información del estudiante');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Estadísticas rápidas - Colores unificados
  const quickStats = [
    { 
      title: 'Asistencias Este Mes', 
      value: dashboardStats.asistenciasEstesMes, 
      icon: <CheckCircleIcon sx={{ fontSize: 32 }} />, 
      description: 'Días que has asistido este mes',
      color: '#4A90E2',
      bgColor: '#E3F2FD'
    },
    { 
      title: 'Porcentaje General', 
      value: `${dashboardStats.porcentajeAsistencia}%`, 
      icon: <TrendingUpIcon sx={{ fontSize: 32 }} />, 
      description: 'Tu porcentaje total de asistencia',
      color: '#4A90E2',
      bgColor: '#E3F2FD'
    },
    { 
      title: 'Faltas Este Mes', 
      value: dashboardStats.faltasEstesMes, 
      icon: <CancelIcon sx={{ fontSize: 32 }} />, 
      description: 'Faltas sin justificar este mes',
      color: '#E91E63',
      bgColor: '#FCE4EC'
    },
    { 
      title: 'Justificaciones', 
      value: dashboardStats.justificacionesAprobadas, 
      icon: <AssignmentIcon sx={{ fontSize: 32 }} />, 
      description: 'Justificaciones aprobadas',
      color: '#4CAF50',
      bgColor: '#E8F5E9'
    }
  ];

  // Accesos rápidos - Colores unificados y modernos
  const quickActions = [
    {
      title: 'Mi Perfil',
      description: 'Ver y editar información personal',
      icon: <PersonIcon sx={{ fontSize: 28 }} />,
      path: '/app/mi-perfil',
      color: '#4A90E2',
      bgColor: '#E3F2FD'
    },
    {
      title: 'Mis Asistencias',
      description: 'Consultar historial completo',
      icon: <CalendarMonthIcon sx={{ fontSize: 28 }} />,
      path: '/app/mis-asistencias',
      color: '#4CAF50',
      bgColor: '#E8F5E9'
    },
    {
      title: 'Generar QR',
      description: 'Código para marcar asistencia',
      icon: <QrCodeIcon sx={{ fontSize: 28 }} />,
      path: '/app/generar-qr',
      color: '#9C27B0',
      bgColor: '#F3E5F5'
    },
    {
      title: 'Mis Justificaciones',
      description: 'Enviar y consultar justificaciones',
      icon: <AssignmentIcon sx={{ fontSize: 28 }} />,
      path: '/app/mis-justificaciones',
      color: '#FF9800',
      bgColor: '#FFF3E0'
    }
  ];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Cargando tu información...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}

      {/* Header Minimalista - Sin Gradiente */}
      <Box sx={{ 
        mb: 4, 
        p: 3,
        borderRadius: 3,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        transition: 'all 0.3s ease',
        '&:hover': {
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          borderColor: 'rgba(74, 144, 226, 0.3)'
        }
      }}>
        <Box display="flex" alignItems="center" gap={3} flexWrap={{ xs: 'wrap', md: 'nowrap' }}>
          <Avatar
            src={getProfilePhotoUrl(studentData.foto_perfil)}
            sx={{
              width: { xs: 70, md: 80 },
              height: { xs: 70, md: 80 },
              fontSize: '2rem',
              border: '2px solid',
              borderColor: 'divider',
              bgcolor: '#E3F2FD',
              color: '#4A90E2',
              transition: 'all 0.3s ease',
              cursor: 'pointer',
              '&:hover': {
                transform: 'scale(1.05)',
                borderColor: '#4A90E2',
                boxShadow: '0 4px 12px rgba(74, 144, 226, 0.2)'
              }
            }}
            onClick={() => navigate('/app/mi-perfil')}
          >
            {!studentData.foto_perfil && `${studentData.nombre?.charAt(0) || ''}${studentData.apellidos?.charAt(0) || ''}`}
          </Avatar>
          
          <Box flex={1}>
            <Typography variant="h4" gutterBottom sx={{ fontWeight: '600', mb: 0.5, color: 'text.primary' }}>
              ¡Bienvenido, {studentData.nombre}!
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', mb: 0.5 }}>
              Panel de Estudiante - Restaurante Escolar
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.disabled' }}>
              Matrícula: {studentData.matricula} • {studentData.grado} - {studentData.jornada}
            </Typography>
          </Box>

          {/* Botones de Acción Minimalistas */}
          <Box display="flex" gap={1}>
            <Tooltip title="Descargar mi carnet">
              <IconButton
                sx={{
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                  color: 'text.secondary',
                  transition: 'all 0.2s ease',
                  '&:hover': { 
                    bgcolor: '#E3F2FD',
                    borderColor: '#4A90E2',
                    color: '#4A90E2',
                    transform: 'translateY(-2px)'
                  }
                }}
                onClick={() => navigate('/app/generar-qr?action=carnet')}
              >
                <DownloadIcon />
              </IconButton>
            </Tooltip>
            <Tooltip title="Imprimir código QR">
              <IconButton
                sx={{
                  bgcolor: 'background.default',
                  border: '1px solid',
                  borderColor: 'divider',
                  color: 'text.secondary',
                  transition: 'all 0.2s ease',
                  '&:hover': { 
                    bgcolor: '#E3F2FD',
                    borderColor: '#4A90E2',
                    color: '#4A90E2',
                    transform: 'translateY(-2px)'
                  }
                }}
                onClick={() => navigate('/app/generar-qr?action=qr')}
              >
                <PrintIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Estadísticas Rápidas - Diseño Modernizado */}
        {quickStats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card
              sx={{
                background: stat.bgColor,
                border: `2px solid ${stat.color}15`,
                borderRadius: 3,
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: `0 8px 24px ${stat.color}25`,
                  transform: 'translateY(-8px)',
                  borderColor: `${stat.color}40`
                }
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box display="flex" alignItems="flex-start" justifyContent="space-between">
                  <Box flex={1}>
                    <Typography variant="h3" sx={{ color: stat.color, fontWeight: 'bold', mb: 0.5 }}>
                      {stat.value}
                    </Typography>
                    <Typography variant="h6" sx={{ color: stat.color, fontWeight: '600', mb: 1 }}>
                      {stat.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {stat.description}
                    </Typography>
                  </Box>
                  <Box 
                    sx={{ 
                      color: stat.color, 
                      opacity: 0.8,
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        opacity: 1,
                        transform: 'rotate(15deg) scale(1.1)'
                      }
                    }}
                  >
                    {stat.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}

        {/* Resumen de Asistencias Modernizado */}
        <Grid item xs={12} md={6}>
          <Card sx={{ 
            borderRadius: 3,
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 8px 24px rgba(74, 144, 226, 0.15)',
              transform: 'translateY(-4px)'
            }
          }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: '600', color: '#4A90E2', mb: 3 }}>
                Resumen de Asistencias
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={4}>
                  <Box sx={{ 
                    textAlign: 'center',
                    p: 2,
                    borderRadius: 2,
                    background: '#E8F5E9',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      boxShadow: '0 4px 12px rgba(76, 175, 80, 0.2)'
                    }
                  }}>
                    <CheckCircleIcon sx={{ fontSize: 36, color: '#4CAF50', mb: 1 }} />
                    <Typography variant="h4" sx={{ color: '#4CAF50', fontWeight: 'bold' }}>
                      {dashboardStats.totalAsistencias}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: '500' }}>
                      Asistencias
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={4}>
                  <Box sx={{ 
                    textAlign: 'center',
                    p: 2,
                    borderRadius: 2,
                    background: '#FCE4EC',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      boxShadow: '0 4px 12px rgba(233, 30, 99, 0.2)'
                    }
                  }}>
                    <CancelIcon sx={{ fontSize: 36, color: '#E91E63', mb: 1 }} />
                    <Typography variant="h4" sx={{ color: '#E91E63', fontWeight: 'bold' }}>
                      {dashboardStats.faltasEstesMes}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: '500' }}>
                      Faltas
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={4}>
                  <Box sx={{ 
                    textAlign: 'center',
                    p: 2,
                    borderRadius: 2,
                    background: '#E3F2FD',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      boxShadow: '0 4px 12px rgba(74, 144, 226, 0.2)'
                    }
                  }}>
                    <AssignmentIcon sx={{ fontSize: 36, color: '#4A90E2', mb: 1 }} />
                    <Typography variant="h4" sx={{ color: '#4A90E2', fontWeight: 'bold' }}>
                      {dashboardStats.justificacionesAprobadas}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: '500' }}>
                      Justificadas
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Información Personal Modernizada */}
        <Grid item xs={12} md={6}>
          <Card sx={{ 
            borderRadius: 3,
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
            transition: 'all 0.3s ease',
            '&:hover': {
              boxShadow: '0 8px 24px rgba(74, 144, 226, 0.15)',
              transform: 'translateY(-4px)'
            }
          }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h5" gutterBottom sx={{ fontWeight: '600', color: '#4A90E2', mb: 3 }}>
                Mi Información
              </Typography>
              
              <Box display="flex" alignItems="center" gap={2} sx={{ 
                mb: 2, 
                p: 2, 
                borderRadius: 2, 
                bgcolor: '#F5F5F5',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: '#E3F2FD',
                  transform: 'translateX(4px)'
                }
              }}>
                <SchoolIcon sx={{ color: '#4A90E2', fontSize: 28 }} />
                <Box flex={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: '500' }}>
                    Nombre Completo
                  </Typography>
                  <Typography variant="body1" fontWeight="600">
                    {studentData.nombre} {studentData.apellidos}
                  </Typography>
                </Box>
              </Box>
              
              <Divider sx={{ my: 2 }} />
              
              <Box display="flex" alignItems="center" gap={2} sx={{ 
                p: 2, 
                borderRadius: 2, 
                bgcolor: '#F5F5F5',
                transition: 'all 0.2s ease',
                '&:hover': {
                  bgcolor: '#E8F5E9',
                  transform: 'translateX(4px)'
                }
              }}>
                <ScheduleIcon sx={{ color: '#4CAF50', fontSize: 28 }} />
                <Box flex={1}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: '500' }}>
                    Información Académica
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 0.5 }}>
                    <strong>Grado:</strong> {studentData.grado} • <strong>Jornada:</strong> {studentData.jornada}
                  </Typography>
                </Box>
              </Box>

              <Button
                variant="contained"
                fullWidth
                startIcon={<PersonIcon />}
                onClick={() => navigate('/app/mi-perfil')}
                sx={{ 
                  mt: 3,
                  bgcolor: '#4A90E2',
                  borderRadius: 2,
                  py: 1.5,
                  fontWeight: '600',
                  textTransform: 'none',
                  fontSize: '1rem',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    bgcolor: '#357ABD',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 20px rgba(74, 144, 226, 0.4)'
                  }
                }}
              >
                Ver Perfil Completo
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Accesos Rápidos Modernizados */}
        <Grid item xs={12}>
          <Box mb={2} display="flex" alignItems="center" gap={1.5}>
            <RocketLaunchIcon sx={{ fontSize: 28, color: '#4A90E2' }} />
            <Typography variant="h5" sx={{ fontWeight: '600', color: 'text.primary' }}>
              Accesos Rápidos
            </Typography>
          </Box>
          <Grid container spacing={3}>
            {quickActions.map((action, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Card
                  sx={{
                    cursor: 'pointer',
                    borderRadius: 3,
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    border: '2px solid',
                    borderColor: 'divider',
                    backgroundColor: 'background.paper',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: `0 12px 32px ${action.color}25`,
                      borderColor: action.color,
                      '& .access-icon': {
                        backgroundColor: action.color,
                        color: 'white',
                        transform: 'rotate(10deg) scale(1.1)'
                      }
                    }
                  }}
                  onClick={() => navigate(action.path)}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box display="flex" alignItems="flex-start" gap={2}>
                      <Box
                        className="access-icon"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          backgroundColor: action.bgColor,
                          color: action.color,
                          transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        {action.icon}
                      </Box>
                      <Box flex={1}>
                        <Typography variant="h6" sx={{ fontWeight: '600', color: 'text.primary', mb: 0.5 }}>
                          {action.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                          {action.description}
                        </Typography>
                      </Box>
                      <ArrowForwardIcon sx={{ color: 'text.disabled', fontSize: 20, transition: 'all 0.3s ease' }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
};

export default EstudianteDashboard;