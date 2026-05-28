import { useState, useEffect } from 'react';
import { 
  Typography, 
  Box, 
  Grid, 
  Card, 
  CardContent, 
  Button,
  Avatar,
  Skeleton
} from '@mui/material';
import { 
  School, 
  QrCodeScanner as QrCodeScannerIcon,
  Today as TodayIcon,
  People as PeopleIcon,
  Schedule as ScheduleIcon,
  Assignment as AssignmentIcon,
  History as HistoryIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import ApiService from 'services/ApiService';
import MainCard from 'components/Card/MainCard';
import { useNotification } from '../../contexts/NotificationContext';
import SessionManager from '../../components/SessionManager';

const AlfabetizadorDashboard = () => {
  const { showError } = useNotification();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState({
    totalAsistenciasRegistradas: 0,
    asistenciasHoy: 0,
    horasTrabajadas: 0,
    sesionesTotales: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAlfabetizadorStats();
  }, []);

  const loadAlfabetizadorStats = async () => {
    try {
      setLoading(true);
      
      // 🎯 USAR NUEVO ENDPOINT DE ESTADÍSTICAS PERSONALES
      const statsResponse = await ApiService.get('/sesiones/mis-estadisticas');
      const data = statsResponse?.data;
      
      if (data) {
        setStats({
          horasTrabajadas: parseFloat(data.sesiones?.total_horas) || 0,
          sesionesTotales: parseInt(data.sesiones?.total_sesiones) || 0,
          totalAsistenciasRegistradas: parseInt(data.asistencias?.total) || 0,
          asistenciasHoy: parseInt(data.asistencias?.hoy) || 0
        });
      } else {
        // Valores por defecto si no hay datos
        setStats({
          horasTrabajadas: 0,
          sesionesTotales: 0,
          totalAsistenciasRegistradas: 0,
          asistenciasHoy: 0
        });
      }
      
    } catch (error) {
      console.error('Error cargando estadísticas del alfabetizador:', error);
      showError('Error al cargar las estadísticas');
      setStats({
        totalAsistenciasRegistradas: 0,
        asistenciasHoy: 0,
        horasTrabajadas: 0,
        sesionesTotales: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const StatsCard = ({ title, value, icon, color, subtitle }) => (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ bgcolor: `${color}.main`, mr: 2, width: 56, height: 56 }}>
            {icon}
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              {title}
            </Typography>
            {loading ? (
              <Skeleton variant="text" width="80%" height={40} />
            ) : (
              <Typography variant="h3" component="div" color={`${color}.main`} fontWeight="bold">
                {value}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <School color="primary" />
          Panel de Alfabetizador
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Bienvenido/a {user?.nombre || 'Alfabetizador'}, aquí están tus estadísticas personales
        </Typography>
      </Box>

      {/* 📊 ESTADÍSTICAS PERSONALES DEL ALFABETIZADOR */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Horas Trabajadas"
            value={loading ? '...' : `${stats.horasTrabajadas}h`}
            icon={<ScheduleIcon sx={{ fontSize: 30 }} />}
            color="primary"
            subtitle="Total acumulado"
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Personas Ingresadas (Total)"
            value={loading ? '...' : stats.totalAsistenciasRegistradas}
            icon={<PeopleIcon sx={{ fontSize: 30 }} />}
            color="success"
            subtitle="Asistencias registradas"
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Personas Hoy"
            value={loading ? '...' : stats.asistenciasHoy}
            icon={<TodayIcon sx={{ fontSize: 30 }} />}
            color="info"
            subtitle="Registradas en el día"
          />
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <StatsCard
            title="Sesiones Totales"
            value={loading ? '...' : stats.sesionesTotales}
            icon={<AssignmentIcon sx={{ fontSize: 30 }} />}
            color="warning"
            subtitle="Sesiones de trabajo"
          />
        </Grid>
      </Grid>

      {/* 🔗 ACCESOS DIRECTOS */}
      <MainCard title="Accesos Directos">
        <Grid container spacing={3}>
          {/* Escanear Código QR */}
          <Grid item xs={12} sm={6} md={4}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: 6,
                  transform: 'translateY(-4px)'
                }
              }}
              onClick={() => navigate('/app/asistencia/scanner')}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Avatar sx={{ 
                  bgcolor: 'primary.main', 
                  mx: 'auto', 
                  mb: 2, 
                  width: 72, 
                  height: 72 
                }}>
                  <QrCodeScannerIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Escanear Código QR
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Registra asistencia usando códigos QR
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Registro de Suplentes */}
          <Grid item xs={12} sm={6} md={4}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: 6,
                  transform: 'translateY(-4px)'
                }
              }}
              onClick={() => navigate('/app/asistencia/suplentes')}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Avatar sx={{ 
                  bgcolor: 'success.main', 
                  mx: 'auto', 
                  mb: 2, 
                  width: 72, 
                  height: 72 
                }}>
                  <AssignmentIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Registro de Suplentes
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Gestiona estudiantes suplentes
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Historial Completo */}
          <Grid item xs={12} sm={6} md={4}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  boxShadow: 6,
                  transform: 'translateY(-4px)'
                }
              }}
              onClick={() => navigate('/app/asistencia/historial')}
            >
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Avatar sx={{ 
                  bgcolor: 'info.main', 
                  mx: 'auto', 
                  mb: 2, 
                  width: 72, 
                  height: 72 
                }}>
                  <HistoryIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  Historial Completo
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Consulta el historial de asistencias
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </MainCard>

      {/* Gestor de sesiones flotante */}
      <SessionManager onSessionChange={loadAlfabetizadorStats} />
    </Box>
  );
};

export default AlfabetizadorDashboard;
