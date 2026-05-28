import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Grid,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Alert,
  CircularProgress,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Tooltip
} from '@mui/material';
import {
  EventAvailable as PresentIcon,
  EventBusy as AbsentIcon,
  Assignment as JustifiedIcon,
  CalendarMonth as CalendarIcon,
  TrendingUp as StatsIcon
} from '@mui/icons-material';

import ApiService from 'services/ApiService';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from 'contexts/NotificationContext';

const MisAsistencias = () => {
  // ✅ Hook de notificaciones unificado
  const { showError } = useNotification();
  
  const [attendanceData, setAttendanceData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [loading, setLoading] = useState(true);
  // ❌ ELIMINADO: Estado local de error - Ahora se usa notificación de isla dinámica
  // const [error, setError] = useState('');
  
  const [filters, setFilters] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    status: 'todos'
  });

  const [stats, setStats] = useState({
    totalDias: 0,
    presentes: 0,
    ausentes: 0,
    justificadas: 0,
    porcentajeAsistencia: 0
  });

  const applyFilters = useCallback((data) => {
    let filtered = [...data];

    if (filters.status !== 'todos') {
      filtered = filtered.filter(record => {
        if (filters.status === 'presente') return record.presente === true;
        if (filters.status === 'ausente') return record.presente === false && record.justificada === false;
        if (filters.status === 'justificado') return record.justificada === true;
        return true;
      });
    }

    setFilteredData(filtered);
  }, [filters.status]);

  const calculateStats = useCallback((data) => {
    // Calcular días laborales del mes actual (lunes a viernes, excluyendo futuros)
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Resetear hora para comparación correcta
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    let diasLaborales = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day);
      const dayOfWeek = date.getDay();
      
      // Solo contar días laborales (lunes a viernes) que no sean futuros
      if (dayOfWeek !== 0 && dayOfWeek !== 6 && date <= today) {
        diasLaborales++;
      }
    }
    
    const presentes = data.filter(record => record.presente === true).length;
    const justificadas = data.filter(record => record.justificada === true).length;
    const ausentes = diasLaborales - presentes - justificadas; // Los que no están registrados ni justificados
    const porcentajeAsistencia = diasLaborales > 0 ? ((presentes / diasLaborales) * 100).toFixed(1) : 0;

    setStats({
      totalDias: diasLaborales,
      presentes,
      ausentes,
      justificadas,
      porcentajeAsistencia: parseFloat(porcentajeAsistencia)
    });
  }, []);

  const loadAttendanceData = useCallback(async () => {
    try {
      setLoading(true);
      // ❌ Ya no se usa: setError('');

      const response = await ApiService.get('/students/my-attendance');
      console.log('[MisAsistencias] Attendance Response:', response);

      if (response.status === 'SUCCESS') {
        let attendance = response.data || [];
        
        // ✅ FILTRO ADICIONAL: Excluir sábados y domingos por seguridad
        attendance = attendance.filter(record => {
          const date = new Date(record.fecha);
          const dayOfWeek = date.getDay();
          return dayOfWeek !== 0 && dayOfWeek !== 6; // Excluir domingo (0) y sábado (6)
        });
        
        setAttendanceData(attendance);
        applyFilters(attendance);
        calculateStats(attendance);
      } else {
        showError('No se pudieron cargar las asistencias');
      }
    } catch (error) {
      console.error('Error loading attendance:', error);
      showError('Error cargando el historial de asistencias');
    } finally {
      setLoading(false);
    }
  }, [applyFilters, calculateStats]);

  useEffect(() => {
    loadAttendanceData();
  }, [loadAttendanceData]);

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-CO', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
  };

  const getStatusChip = (record) => {
    if (record.presente) {
      return (
        <Chip 
          icon={<PresentIcon />} 
          label="Presente" 
          size="small"
          sx={{
            bgcolor: '#E8F5E9',
            color: '#2E7D32',
            fontWeight: 600,
            border: '1px solid #4caf50'
          }}
        />
      );
    } else if (record.justificada) {
      return (
        <Chip 
          icon={<JustifiedIcon />} 
          label="Justificada" 
          size="small"
          sx={{
            bgcolor: '#E3F2FD',
            color: '#1565c0',
            fontWeight: 600,
            border: '1px solid #2196f3'
          }}
        />
      );
    } else {
      return (
        <Chip 
          icon={<AbsentIcon />} 
          label="Ausente" 
          size="small"
          sx={{
            bgcolor: '#FFEBEE',
            color: '#C62828',
            fontWeight: 600,
            border: '1px solid #f44336'
          }}
        />
      );
    }
  };

  const StatCard = ({ title, value, subtitle, icon, color = '#4A90E2', bgColor = '#E3F2FD' }) => (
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
          boxShadow: '0 8px 16px rgba(0,0,0,0.1)',
          transform: 'translateY(-4px)'
        }
      }}
    >
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Box>
          <Typography variant="h3" fontWeight="700" color={color} mb={0.5}>
            {value}
          </Typography>
          <Typography variant="body1" color="text.primary" fontWeight="600" mb={0.5}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box 
          sx={{ 
            bgcolor: bgColor,
            color: color,
            p: 2,
            borderRadius: 3,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {icon}
        </Box>
      </Box>
    </Paper>
  );

  // Calendario visual de asistencias del mes actual
  const CalendarView = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
    
    const getDayStatus = (day) => {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const currentDate = new Date(currentYear, currentMonth, day);
      const dayOfWeek = currentDate.getDay();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      // Ignorar sábados (6) y domingos (0)
      if (dayOfWeek === 0 || dayOfWeek === 6) return null;
      
      // No marcar días futuros
      if (currentDate > today) return null;
      
      const record = attendanceData.find(r => r.fecha.startsWith(dateStr));
      
      if (!record) return 'ausente'; // Si no hay registro, es ausente (ROJO)
      if (record.presente === true) return 'presente';
      if (record.justificada === true) return 'justificada';
      return 'ausente';
    };

    const getDayColor = (status) => {
      if (status === 'presente') return '#4caf50';
      if (status === 'justificada') return '#2196f3'; // Azul para justificadas
      if (status === 'ausente') return '#f44336';
      return 'transparent';
    };

    const getDayBgColor = (status) => {
      if (status === 'presente') return '#E8F5E9';
      if (status === 'justificada') return '#E3F2FD'; // Azul claro para justificadas
      if (status === 'ausente') return '#FFEBEE';
      return '#fafafa';
    };

    const weeks = [];
    let week = Array(firstDayOfMonth).fill(null);
    
    for (let day = 1; day <= daysInMonth; day++) {
      week.push(day);
      if (week.length === 7) {
        weeks.push(week);
        week = [];
      }
    }
    
    if (week.length > 0) {
      while (week.length < 7) week.push(null);
      weeks.push(week);
    }

    const getStatusLabel = (status) => {
      if (status === 'presente') return 'Presente';
      if (status === 'justificada') return 'Justificada';
      if (status === 'ausente') return 'Ausente';
      return 'Sin registro';
    };

    return (
      <Box>
        {/* Encabezado de días */}
        <Grid container spacing={1} mb={1}>
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(day => (
            <Grid item xs key={day}>
              <Box 
                textAlign="center" 
                py={1}
                sx={{
                  bgcolor: '#f8f9fa',
                  borderRadius: 2
                }}
              >
                <Typography 
                  variant="body2" 
                  fontWeight="700" 
                  color="text.primary"
                >
                  {day}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
        
        {/* Días del mes */}
        {weeks.map((week, weekIdx) => (
          <Grid container spacing={1} key={weekIdx} sx={{ mb: 1 }}>
            {week.map((day, dayIdx) => {
              const status = day ? getDayStatus(day) : null;
              const isToday = day === new Date().getDate() && 
                             currentMonth === new Date().getMonth() && 
                             currentYear === new Date().getFullYear();
              
              return (
                <Grid item xs key={dayIdx}>
                  <Tooltip 
                    title={day ? getStatusLabel(status) : ''}
                    arrow
                    placement="top"
                  >
                    <Box
                      sx={{
                        minHeight: 56,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: day ? getDayBgColor(status) : 'transparent',
                        color: status ? getDayColor(status) : 'text.secondary',
                        borderRadius: 2,
                        border: '2px solid',
                        borderColor: isToday ? '#4A90E2' : status ? getDayColor(status) : '#e0e0e0',
                        cursor: day ? 'pointer' : 'default',
                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                        position: 'relative',
                        '&:hover': {
                          transform: day && status ? 'translateY(-4px) scale(1.05)' : 'none',
                          boxShadow: day && status ? '0 8px 16px rgba(0,0,0,0.15)' : 'none',
                          zIndex: 10
                        }
                      }}
                    >
                      {day && (
                        <Box textAlign="center">
                          <Typography 
                            variant="h6" 
                            fontWeight={isToday ? '700' : '600'}
                            color={status ? getDayColor(status) : 'text.primary'}
                          >
                            {day}
                          </Typography>
                          {isToday && (
                            <Typography 
                              variant="caption" 
                              sx={{ 
                                display: 'block',
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                color: '#4A90E2',
                                mt: -0.5
                              }}
                            >
                              Hoy
                            </Typography>
                          )}
                        </Box>
                      )}
                    </Box>
                  </Tooltip>
                </Grid>
              );
            })}
          </Grid>
        ))}
      </Box>
    );
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Cargando mis asistencias...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header Modernizado */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          mb: 3, 
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper'
        }}
      >
        <Box display="flex" alignItems="center" gap={2}>
          <Box
            sx={{
              bgcolor: '#E3F2FD',
              color: '#4A90E2',
              p: 2,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <CalendarIcon sx={{ fontSize: 40 }} />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="700" color="text.primary">
              Mis Asistencias
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Historial completo de asistencia al comedor escolar
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* ❌ ELIMINADO: Alert local - Ahora todas las notificaciones salen de la isla dinámica */}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Porcentaje de Asistencia"
            value={stats.porcentajeAsistencia + '%'}
            subtitle={stats.presentes + ' de ' + stats.totalDias + ' días laborales'}
            icon={<StatsIcon sx={{ fontSize: 35 }} />}
            color={stats.porcentajeAsistencia >= 80 ? '#2E7D32' : '#F57C00'}
            bgColor={stats.porcentajeAsistencia >= 80 ? '#E8F5E9' : '#FFF3E0'}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Días Presentes"
            value={stats.presentes}
            subtitle="Asistencias registradas"
            icon={<PresentIcon sx={{ fontSize: 35 }} />}
            color="#2E7D32"
            bgColor="#E8F5E9"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Faltas Justificadas"
            value={stats.justificadas}
            subtitle="Aprobadas"
            icon={<JustifiedIcon sx={{ fontSize: 35 }} />}
            color="#1565c0"
            bgColor="#E3F2FD"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Faltas sin Justificar"
            value={stats.ausentes}
            subtitle="Sin justificación"
            icon={<AbsentIcon sx={{ fontSize: 35 }} />}
            color="#C62828"
            bgColor="#FFEBEE"
          />
        </Grid>
      </Grid>

      {/* Calendario Visual del Mes */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper'
            }}
          >
            <Typography 
              variant="h5" 
              fontWeight="600" 
              color="text.primary" 
              mb={3}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
            >
              <CalendarIcon sx={{ color: '#4A90E2', fontSize: 28 }} />
              {`Calendario de Asistencias - ${new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}`}
            </Typography>
            
            <CalendarView />
            
            <Box display="flex" gap={3} justifyContent="center" mt={3} flexWrap="wrap">
              <Box display="flex" alignItems="center" gap={1}>
                <Box sx={{ 
                  width: 24, 
                  height: 24, 
                  bgcolor: '#4caf50', 
                  borderRadius: 1.5,
                  border: '1px solid #2E7D32'
                }} />
                <Typography variant="body2" fontWeight="500">Presente</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Box sx={{ 
                  width: 24, 
                  height: 24, 
                  bgcolor: '#2196f3', 
                  borderRadius: 1.5,
                  border: '1px solid #1976d2'
                }} />
                <Typography variant="body2" fontWeight="500">Justificada (Aprobada)</Typography>
              </Box>
              <Box display="flex" alignItems="center" gap={1}>
                <Box sx={{ 
                  width: 24, 
                  height: 24, 
                  bgcolor: '#f44336', 
                  borderRadius: 1.5,
                  border: '1px solid #C62828'
                }} />
                <Typography variant="body2" fontWeight="500">Ausente</Typography>
              </Box>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper'
            }}
          >
            <Typography 
              variant="h5" 
              fontWeight="600" 
              color="text.primary" 
              mb={3}
            >
              Filtrar Asistencias
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Estado</InputLabel>
                  <Select
                    value={filters.status}
                    label="Estado"
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    sx={{
                      borderRadius: 2,
                      '&:hover': {
                        bgcolor: '#f8f9fa'
                      },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#4A90E2',
                        borderWidth: 2
                      }
                    }}
                  >
                    <MenuItem value="todos">Todos los estados</MenuItem>
                    <MenuItem value="presente">Solo Presentes</MenuItem>
                    <MenuItem value="ausente">Solo Ausentes</MenuItem>
                    <MenuItem value="justificado">Solo Justificadas</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Paper>
        </Grid>

        <Grid item xs={12} md={8}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 3,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper'
            }}
          >
            <Typography 
              variant="h5" 
              fontWeight="600" 
              color="text.primary" 
              mb={3}
            >
              {'Historial de Asistencias (' + filteredData.length + ' registros)'}
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <Typography variant="body2" fontWeight="700" color="text.primary">
                        Fecha
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="700" color="text.primary">
                        Estado
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="700" color="text.primary">
                        Hora
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight="700" color="text.primary">
                        Observaciones
                      </Typography>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredData.map((record, index) => (
                    <TableRow 
                      key={index} 
                      hover
                      sx={{
                        '&:hover': {
                          bgcolor: '#f8f9fa'
                        }
                      }}
                    >
                      <TableCell>
                        <Typography variant="body2" fontWeight="500">
                          {formatDate(record.fecha)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {getStatusChip(record)}
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {record.hora_registro || 'No registrada'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {record.observaciones || '-'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                        <Typography variant="body1" color="text.secondary">
                          No hay registros de asistencia disponibles
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default MisAsistencias;
