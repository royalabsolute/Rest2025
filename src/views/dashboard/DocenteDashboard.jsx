import { useState, useEffect } from 'react';
import { 
  Typography, 
  Box, 
  Grid, 
  Card, 
  CardContent, 
  Button,
  Avatar,
  LinearProgress,
  Alert,
  Chip
} from '@mui/material';
import { 
  MenuBook, 
  QrCodeScanner as QrCodeScannerIcon,
  School as SchoolIcon,
  Today as TodayIcon,
  Assessment as AssessmentIcon,
  People as PeopleIcon,
  Assignment as AssignmentIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import ApiService from 'services/ApiService';
import MainCard from 'components/Card/MainCard';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const DocenteDashboard = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    misEstudiantes: 0,
    asistenciaHoy: 0,
    justificacionesPendientes: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      // Cargar datos específicos para docentes
      const response = await ApiService.request('GET', '/public/admin-dashboard-stats');
      
      setStats({
        misEstudiantes: response.data.totalEstudiantes || 0,
        asistenciaHoy: response.data.asistenciaHoy || 0,
        justificacionesPendientes: response.data.justificacionesPendientes || 0
      });
      setError('');
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      showError('Error cargando los datos del dashboard');
      setStats({
        misEstudiantes: 0,
        asistenciaHoy: 0,
        justificacionesPendientes: 0
      });
    } finally {
      setLoading(false);
    }
  };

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
        <MenuBook color="primary" />
        Panel de Docente
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Registra asistencia, consulta estudiantes y gestiona las actividades de tu clase
      </Typography>

      {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}

      {/* Estadísticas Principales */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={4}>
          <StatsCard
            title="Mis Estudiantes"
            value={stats.misEstudiantes}
            icon={<SchoolIcon />}
            color="primary"
            subtitle="Estudiantes asignados"
            onClick={() => navigate('/estudiantes')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatsCard
            title="Presentes Hoy"
            value={stats.asistenciaHoy}
            icon={<TodayIcon />}
            color="success"
            subtitle="Asistencia del día"
            onClick={() => navigate('/asistencia/historial')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={4}>
          <StatsCard
            title="Justificaciones"
            value={stats.justificacionesPendientes}
            icon={<AssignmentIcon />}
            color="warning"
            subtitle="Por revisar"
            onClick={() => navigate('/justificaciones/pendientes')}
          />
        </Grid>
      </Grid>

      {/* Herramientas de Trabajo */}
      <MainCard title="Herramientas de Trabajo">
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)',
                  transition: 'all 0.3s ease'
                }
              }}
              onClick={() => navigate('/asistencia/scanner')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'primary.main', mx: 'auto', mb: 2, width: 64, height: 64 }}>
                  <QrCodeScannerIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h6" color="primary" gutterBottom>
                  Escáner de Asistencia
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Registra la asistencia de tus estudiantes escaneando sus códigos QR
                </Typography>
                <Button variant="contained" fullWidth>
                  Escanear Códigos
                </Button>
              </CardContent>
            </Card>
          </Grid>
          
          <Grid item xs={12} md={6}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                '&:hover': {
                  boxShadow: 3,
                  transform: 'translateY(-2px)',
                  transition: 'all 0.3s ease'
                }
              }}
              onClick={() => navigate('/asistencia/manual')}
            >
              <CardContent sx={{ textAlign: 'center', py: 3 }}>
                <Avatar sx={{ bgcolor: 'secondary.main', mx: 'auto', mb: 2, width: 64, height: 64 }}>
                  <EditIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h6" color="primary" gutterBottom>
                  Registro Manual
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Registra asistencia manualmente cuando no sea posible usar QR
                </Typography>
                <Button variant="outlined" fullWidth>
                  Registro Manual
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </MainCard>

      {/* Acciones Rápidas */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12} md={6}>
          <MainCard title="Mis Estudiantes">
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Consulta la información de los estudiantes asignados a tus clases
              </Typography>
              <Button 
                variant="contained" 
                fullWidth
                startIcon={<PeopleIcon />}
                onClick={() => navigate('/estudiantes')}
              >
                Ver Mis Estudiantes
              </Button>
            </Box>
          </MainCard>
        </Grid>
        
        <Grid item xs={12} md={6}>
          <MainCard title="Historial de Asistencia">
            <Box sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
                Revisa el historial de asistencia y genera reportes de tu clase
              </Typography>
              <Button 
                variant="outlined" 
                fullWidth
                startIcon={<AssessmentIcon />}
                onClick={() => navigate('/asistencia/historial')}
              >
                Ver Historial
              </Button>
            </Box>
          </MainCard>
        </Grid>
      </Grid>

      {/* Actividades del Día */}
      <MainCard title="Actividades del Día" sx={{ mt: 3 }}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ textAlign: 'center' }}>
              <Chip label="Matutino" color="primary" />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Registrar asistencia matutina
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ textAlign: 'center' }}>
              <Chip label="Recreo" color="secondary" />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Control de comedor
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ textAlign: 'center' }}>
              <Chip label="Vespertino" color="warning" />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Verificar asistencia vespertina
              </Typography>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Box sx={{ textAlign: 'center' }}>
              <Chip label="Reporte" color="info" />
              <Typography variant="body2" sx={{ mt: 1 }}>
                Generar reporte diario
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </MainCard>
    </Box>
  );
};

export default DocenteDashboard;
