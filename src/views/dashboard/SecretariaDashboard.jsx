import { useState, useEffect } from 'react';
import { 
  Typography, 
  Box, 
  Grid, 
  Card, 
  CardContent, 
  Avatar,
  Alert,
  LinearProgress
} from '@mui/material';
import { 
  Work, 
  School as SchoolIcon,
  Assignment as AssignmentIcon,
  Today as TodayIcon,
  PersonAdd as PersonAddIcon,
  Assessment as AssessmentIcon,
  Pending as PendingIcon,
  QrCode2 as QrCodeIcon,
  RocketLaunch as RocketLaunchIcon,
  ArrowForward as ArrowForwardIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import ApiService from 'services/ApiService';
import useRoleBasedApi from '../../hooks/useRoleBasedApi';
import { useAuth } from '../../hooks/useAuth';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const SecretariaDashboard = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const navigate = useNavigate();
  const { endpoints, permissions } = useRoleBasedApi();
  const { user } = useAuth();
  
  // Detectar el rol para mostrar el título correcto
  const isCoordinador = user?.rol === 'coordinador_convivencia';
  const panelTitle = isCoordinador ? 'Panel Coordinador de Convivencia' : 'Panel de Secretaría';
  const panelSubtitle = isCoordinador 
    ? 'Coordina la convivencia escolar, gestiona estudiantes y supervisa asistencia'
    : 'Gestiona estudiantes, supervisa asistencia y genera reportes del restaurante escolar';
  
  console.log('[SecretariaDashboard] Componente cargado');
  console.log('[SecretariaDashboard] Rol:', user?.rol);
  console.log('[SecretariaDashboard] Es Coordinador:', isCoordinador);
  console.log('[SecretariaDashboard] Endpoints:', endpoints);
  console.log('[SecretariaDashboard] Permissions:', permissions);
  
  const [stats, setStats] = useState({
    totalEstudiantes: 0,
    estudiantesPendientes: 0,
    asistenciaHoy: 0,
    justificacionesPendientes: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('[SecretariaDashboard] Cargando datos del dashboard...');
      console.log('[SecretariaDashboard] Endpoints disponibles:', endpoints);
      
      // Verificar que los endpoints existen
      if (!endpoints?.students || !endpoints?.justifications) {
        console.warn('[SecretariaDashboard] Endpoints no disponibles, usando datos por defecto');
        setStats({
          totalEstudiantes: 0,
          estudiantesPendientes: 0,
          asistenciaHoy: 0,
          justificacionesPendientes: 0
        });
        setLoading(false);
        return;
      }
      
      // Usar endpoints basados en el rol del usuario
      const [pendingStudentsRes, validatedStudentsRes, justificationsRes] = await Promise.allSettled([
        ApiService.get(endpoints.students.pending),
        ApiService.get(endpoints.students.validated),
        ApiService.get(endpoints.justifications.pending)
      ]);
      
      console.log('[SecretariaDashboard] Respuestas:', {
        pending: pendingStudentsRes.status,
        validated: validatedStudentsRes.status,
        justifications: justificationsRes.status
      });
      
      let pendingStudents = 0;
      let totalStudents = 0;
      let pendingJustifications = 0;
      
      // Procesar respuesta de estudiantes pendientes
      if (pendingStudentsRes.status === 'fulfilled' && pendingStudentsRes.value?.data) {
        if (pendingStudentsRes.value.data.data && Array.isArray(pendingStudentsRes.value.data.data)) {
          pendingStudents = pendingStudentsRes.value.data.data.length;
        } else if (Array.isArray(pendingStudentsRes.value.data)) {
          pendingStudents = pendingStudentsRes.value.data.length;
        }
      } else if (pendingStudentsRes.status === 'rejected') {
        console.warn('[SecretariaDashboard] Error obteniendo estudiantes pendientes:', pendingStudentsRes.reason);
      }
      
      // Procesar respuesta de estudiantes validados para total
      if (validatedStudentsRes.status === 'fulfilled' && validatedStudentsRes.value?.data) {
        if (validatedStudentsRes.value.data.data && Array.isArray(validatedStudentsRes.value.data.data)) {
          totalStudents = validatedStudentsRes.value.data.data.length + pendingStudents;
        } else if (Array.isArray(validatedStudentsRes.value.data)) {
          totalStudents = validatedStudentsRes.value.data.length + pendingStudents;
        }
      } else if (validatedStudentsRes.status === 'rejected') {
        console.warn('[SecretariaDashboard] Error obteniendo estudiantes validados:', validatedStudentsRes.reason);
      }
      
      // Procesar respuesta de justificaciones
      if (justificationsRes.status === 'fulfilled' && justificationsRes.value?.data) {
        if (justificationsRes.value.data.data && Array.isArray(justificationsRes.value.data.data)) {
          pendingJustifications = justificationsRes.value.data.data.length;
        } else if (Array.isArray(justificationsRes.value.data)) {
          pendingJustifications = justificationsRes.value.data.length;
        }
      } else if (justificationsRes.status === 'rejected') {
        console.warn('[SecretariaDashboard] Error obteniendo justificaciones:', justificationsRes.reason);
      }
      
      setStats({
        totalEstudiantes: totalStudents,
        estudiantesPendientes: pendingStudents,
        asistenciaHoy: 0,
        justificacionesPendientes: pendingJustifications
      });
      
      console.log('[SecretariaDashboard] Datos del dashboard cargados:', {
        totalEstudiantes: totalStudents,
        estudiantesPendientes: pendingStudents,
        justificacionesPendientes: pendingJustifications
      });
      
    } catch (error) {
      console.error('[SecretariaDashboard] Error loading dashboard data:', error);
      showError('Error cargando datos. Algunos datos pueden no estar disponibles.');
      setStats({
        totalEstudiantes: 0,
        estudiantesPendientes: 0,
        asistenciaHoy: 0,
        justificacionesPendientes: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Gestión de Estudiantes',
      description: 'Validar, gestionar y revisar estudiantes',
      icon: <PersonAddIcon sx={{ fontSize: 28 }} />,
      path: '/app/estudiantes/gestion',
      color: '#4A90E2',
      bgColor: '#E3F2FD'
    },
    {
      title: 'Ver Asistencia Hoy',
      description: 'Revisar asistencia del día actual',
      icon: <TodayIcon sx={{ fontSize: 28 }} />,
      path: '/app/asistencia/hoy',
      color: '#4CAF50',
      bgColor: '#E8F5E9'
    },
    {
      title: 'Historial Completo',
      description: 'Ver reportes y análisis completos',
      icon: <AssessmentIcon sx={{ fontSize: 28 }} />,
      path: '/app/reportes/historial-completo',
      color: '#9C27B0',
      bgColor: '#F3E5F5'
    },
    {
      title: 'Justificaciones',
      description: 'Revisar justificaciones pendientes',
      icon: <AssignmentIcon sx={{ fontSize: 28 }} />,
      path: '/app/justificaciones/pendientes',
      color: '#FF9800',
      bgColor: '#FFF3E0'
    },
    {
      title: 'Códigos QR',
      description: 'Gestionar códigos QR de estudiantes',
      icon: <QrCodeIcon sx={{ fontSize: 28 }} />,
      path: '/app/qr-codes',
      color: '#00BCD4',
      bgColor: '#E0F7FA'
    },
    {
      title: 'Alfabetizadores',
      description: 'Gestión de alfabetizadores',
      icon: <SchoolIcon sx={{ fontSize: 28 }} />,
      path: '/app/alfabetizadores',
      color: '#795548',
      bgColor: '#EFEBE9'
    }
  ];

  const StatsCard = ({ title, value, icon, color, subtitle, onClick }) => (
    <Card 
      sx={{ 
        height: '100%', 
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': onClick ? { 
          boxShadow: 3,
          transform: 'translateY(-2px)',
          transition: 'all 0.3s ease'
        } : {}
      }}
      onClick={onClick}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: `${color}.main`, mr: 2 }}>
            {icon}
          </Avatar>
          <Box>
            <Typography variant="h4" component="div" color={`${color}.main`}>
              {loading ? '...' : value}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              {title}
            </Typography>
          </Box>
        </Box>
        {subtitle && (
          <Typography variant="body2" color="text.secondary">
            {subtitle}
          </Typography>
        )}
        {loading && <LinearProgress sx={{ mt: 1 }} />}
      </CardContent>
    </Card>
  );
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Work color="primary" />
        {panelTitle}
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {panelSubtitle}
      </Typography>

      {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}

      {/* Estadísticas Principales */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Total Estudiantes"
            value={stats.totalEstudiantes}
            icon={<SchoolIcon />}
            color="primary"
            subtitle="Registrados en el sistema"
            onClick={() => navigate('/estudiantes/gestion')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Pendientes de Validar"
            value={stats.estudiantesPendientes}
            icon={<PendingIcon />}
            color="warning"
            subtitle="Requieren aprobación"
            onClick={() => navigate('/estudiantes/gestion')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Asistencia Hoy"
            value={stats.asistenciaHoy}
            icon={<TodayIcon />}
            color="success"
            subtitle="Estudiantes presentes"
            onClick={() => navigate('/asistencia/hoy')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Justificaciones"
            value={stats.justificacionesPendientes}
            icon={<AssignmentIcon />}
            color="info"
            subtitle="Pendientes de revisar"
            onClick={() => navigate('/justificaciones/pendientes')}
          />
        </Grid>
      </Grid>

      {/* Accesos Rápidos - Diseño Moderno Unificado */}
      <Box mb={4}>
        <Box display="flex" alignItems="center" gap={1.5} mb={3}>
          <RocketLaunchIcon sx={{ fontSize: 28, color: '#4A90E2' }} />
          <Typography variant="h5" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Accesos Rápidos
          </Typography>
        </Box>
        <Grid container spacing={2}>
          {quickActions.map((access, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Card
                sx={{
                  cursor: 'pointer',
                  transition: 'all 0.2s ease-in-out',
                  border: '1px solid',
                  borderColor: 'divider',
                  backgroundColor: 'background.paper',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: (theme) => theme.shadows[8],
                    borderColor: access.color,
                    '& .access-icon': {
                      backgroundColor: access.color,
                      color: 'white'
                    }
                  }
                }}
                onClick={() => navigate(access.path)}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box display="flex" alignItems="flex-start" mb={2}>
                    <Box
                      className="access-icon"
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        backgroundColor: access.bgColor,
                        color: access.color,
                        mr: 2,
                        transition: 'all 0.2s ease-in-out'
                      }}
                    >
                      {access.icon}
                    </Box>
                    <Box flex={1}>
                      <Typography variant="h6" sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>
                        {access.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.4 }}>
                        {access.description}
                      </Typography>
                    </Box>
                    <ArrowForwardIcon sx={{ color: 'text.disabled', fontSize: 20 }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Box>
  );
};

export default SecretariaDashboard;
