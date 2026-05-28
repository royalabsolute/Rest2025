import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  ButtonGroup,
  Alert,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Divider,
  TextField
} from '@mui/material';
import {
  Analytics as AnalyticsIcon,
  TrendingUp as TrendingUpIcon,
  Today as TodayIcon,
  CalendarMonth as CalendarMonthIcon,
  School as SchoolIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Assignment as AssignmentIcon,
  Download as DownloadIcon
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import ApiService from 'services/ApiService';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

const ReportesAnalisis = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError } = useNotification();
  const [loading, setLoading] = useState(true);
  const [tipoReporte, setTipoReporte] = useState('diario'); // 'diario' o 'mensual'
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().getMonth() + 1);
  const [añoSeleccionado, setAñoSeleccionado] = useState(new Date().getFullYear());
  const [fechaSeleccionada, setFechaSeleccionada] = useState(new Date().toISOString().split('T')[0]);
  
  const [reporteDiario, setReporteDiario] = useState({});
  const [reporteMensual, setReporteMensual] = useState({});
  const [tendencias, setTendencias] = useState([]);
  const [estadisticasGenerales, setEstadisticasGenerales] = useState({});

  useEffect(() => {
    loadData();
  }, [tipoReporte, fechaSeleccionada, mesSeleccionado, añoSeleccionado]);

  const loadData = async () => {
    try {
      setLoading(true);

      if (tipoReporte === 'diario') {
        await loadReporteDiario();
      } else {
        await loadReporteMensual();
      }

      await loadEstadisticasGenerales();
      await loadTendencias();

    } catch (error) {
      console.error('Error al cargar datos:', error);
      showError('Error al cargar los datos de reportes');
    } finally {
      setLoading(false);
    }
  };

  const loadReporteDiario = async () => {
    try {
      const response = await ApiService.request('GET', `/reportes/diario?fecha=${fechaSeleccionada}`);
      if (response.status === 'SUCCESS') {
        setReporteDiario(response.data);
      }
    } catch (error) {
      console.error('Error al cargar reporte diario:', error);
    }
  };

  const loadReporteMensual = async () => {
    try {
      const response = await ApiService.request('GET', `/reportes/mensual?mes=${mesSeleccionado}&año=${añoSeleccionado}`);
      if (response.status === 'SUCCESS') {
        setReporteMensual(response.data);
      }
    } catch (error) {
      console.error('Error al cargar reporte mensual:', error);
    }
  };

  const loadEstadisticasGenerales = async () => {
    try {
      const response = await ApiService.request('GET', '/reportes/estadisticas-generales');
      if (response.status === 'SUCCESS') {
        setEstadisticasGenerales(response.data);
      }
    } catch (error) {
      console.error('Error al cargar estadísticas generales:', error);
    }
  };

  const loadTendencias = async () => {
    try {
      const response = await ApiService.request('GET', '/reportes/tendencias');
      if (response.status === 'SUCCESS') {
        setTendencias(response.data);
      }
    } catch (error) {
      console.error('Error al cargar tendencias:', error);
    }
  };

  const exportarReporte = async () => {
    try {
      const endpoint = tipoReporte === 'diario' 
        ? `/reportes/exportar-diario?fecha=${fechaSeleccionada}`
        : `/reportes/exportar-mensual?mes=${mesSeleccionado}&año=${añoSeleccionado}`;
      
      const response = await ApiService.request('GET', endpoint);
      if (response.status === 'SUCCESS') {
        // Crear descarga del archivo
        const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `reporte-${tipoReporte}-${tipoReporte === 'diario' ? fechaSeleccionada : `${mesSeleccionado}-${añoSeleccionado}`}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        showSuccess('Reporte exportado exitosamente');
      }
    } catch (error) {
      console.error('Error al exportar reporte:', error);
      showError('Error al exportar el reporte');
    }
  };

  const dataActual = tipoReporte === 'diario' ? reporteDiario : reporteMensual;

  // Datos para gráficos
  const datosGraficoBarras = [
    {
      categoria: 'Estudiantes',
      Asistencias: dataActual.asistencias_estudiantes || 0,
      Faltas: dataActual.faltas_estudiantes || 0,
      Justificaciones: dataActual.justificaciones || 0
    },
    {
      categoria: 'Suplentes',
      Asistencias: dataActual.asistencias_suplentes || 0,
      Faltas: dataActual.faltas_suplentes || 0,
      Justificaciones: 0
    }
  ];

  const datosPieChart = [
    { name: 'Asistencias', value: (dataActual.asistencias_estudiantes || 0) + (dataActual.asistencias_suplentes || 0), color: '#4caf50' },
    { name: 'Faltas', value: (dataActual.faltas_estudiantes || 0) + (dataActual.faltas_suplentes || 0), color: '#f44336' },
    { name: 'Justificaciones', value: dataActual.justificaciones || 0, color: '#ff9800' }
  ];

  const meses = [
    { value: 1, label: 'Enero' },
    { value: 2, label: 'Febrero' },
    { value: 3, label: 'Marzo' },
    { value: 4, label: 'Abril' },
    { value: 5, label: 'Mayo' },
    { value: 6, label: 'Junio' },
    { value: 7, label: 'Julio' },
    { value: 8, label: 'Agosto' },
    { value: 9, label: 'Septiembre' },
    { value: 10, label: 'Octubre' },
    { value: 11, label: 'Noviembre' },
    { value: 12, label: 'Diciembre' }
  ];

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', color: '#1976d2' }}>
        Reportes y Análisis
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom>
        Análisis completo del sistema de asistencia con gráficos y estadísticas detalladas
      </Typography>

      {/* Controles */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={4}>
            <ButtonGroup variant="contained" fullWidth>
              <Button
                onClick={() => setTipoReporte('diario')}
                variant={tipoReporte === 'diario' ? 'contained' : 'outlined'}
                startIcon={<TodayIcon />}
              >
                Diario
              </Button>
              <Button
                onClick={() => setTipoReporte('mensual')}
                variant={tipoReporte === 'mensual' ? 'contained' : 'outlined'}
                startIcon={<CalendarMonthIcon />}
              >
                Mensual
              </Button>
            </ButtonGroup>
          </Grid>
          
          {tipoReporte === 'diario' ? (
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                type="date"
                label="Fecha"
                value={fechaSeleccionada}
                onChange={(e) => setFechaSeleccionada(e.target.value)}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
          ) : (
            <>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Mes</InputLabel>
                  <Select
                    value={mesSeleccionado}
                    label="Mes"
                    onChange={(e) => setMesSeleccionado(e.target.value)}
                  >
                    {meses.map((mes) => (
                      <MenuItem key={mes.value} value={mes.value}>
                        {mes.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Año</InputLabel>
                  <Select
                    value={añoSeleccionado}
                    label="Año"
                    onChange={(e) => setAñoSeleccionado(e.target.value)}
                  >
                    {[2023, 2024, 2025, 2026].map((año) => (
                      <MenuItem key={año} value={año}>
                        {año}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </>
          )}
          
          <Grid item xs={12} md={4}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={exportarReporte}
            >
              Exportar Reporte
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Tarjetas de Resumen */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#e8f5e8' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar sx={{ bgcolor: '#4caf50', mx: 'auto', mb: 1 }}>
                <CheckIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#4caf50' }}>
                {(dataActual.asistencias_estudiantes || 0) + (dataActual.asistencias_suplentes || 0)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Asistencias
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#ffebee' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar sx={{ bgcolor: '#f44336', mx: 'auto', mb: 1 }}>
                <CloseIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#f44336' }}>
                {(dataActual.faltas_estudiantes || 0) + (dataActual.faltas_suplentes || 0)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Total Faltas
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#fff3e0' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar sx={{ bgcolor: '#ff9800', mx: 'auto', mb: 1 }}>
                <AssignmentIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#ff9800' }}>
                {dataActual.justificaciones || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Justificaciones
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ backgroundColor: '#e3f2fd' }}>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar sx={{ bgcolor: '#1976d2', mx: 'auto', mb: 1 }}>
                <SchoolIcon />
              </Avatar>
              <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                {((dataActual.asistencias_estudiantes || 0) / ((dataActual.asistencias_estudiantes || 0) + (dataActual.faltas_estudiantes || 0)) * 100 || 0).toFixed(1)}%
              </Typography>
              <Typography variant="body2" color="text.secondary">
                % Asistencia
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Gráficos */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Comparativo: Estudiantes vs Suplentes
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={datosGraficoBarras}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="categoria" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Asistencias" fill="#4caf50" />
                <Bar dataKey="Faltas" fill="#f44336" />
                <Bar dataKey="Justificaciones" fill="#ff9800" />
              </BarChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Distribución Total
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={datosPieChart}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {datosPieChart.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>

      {/* Tendencias (solo para reporte mensual) */}
      {tipoReporte === 'mensual' && tendencias.length > 0 && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Tendencias del Mes
          </Typography>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={tendencias}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="dia" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="asistencias" stroke="#4caf50" strokeWidth={2} />
              <Line type="monotone" dataKey="faltas" stroke="#f44336" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Paper>
      )}

      {/* Detalle por Grados */}
      {dataActual.por_grados && dataActual.por_grados.length > 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            📚 Detalle por Grados
          </Typography>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Grado</TableCell>
                  <TableCell align="center">Asistencias</TableCell>
                  <TableCell align="center">Faltas</TableCell>
                  <TableCell align="center">% Asistencia</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {dataActual.por_grados.map((grado) => (
                  <TableRow key={grado.grado}>
                    <TableCell>
                      <Chip label={grado.grado} color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={grado.asistencias} color="success" size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={grado.faltas} color="error" size="small" />
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" fontWeight="bold" color={
                        grado.porcentaje_asistencia >= 90 ? 'success.main' :
                        grado.porcentaje_asistencia >= 80 ? 'warning.main' : 'error.main'
                      }>
                        {grado.porcentaje_asistencia.toFixed(1)}%
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      )}
    </Box>
  );
};

export default ReportesAnalisis;
