import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  CircularProgress,
  IconButton,
  Tooltip
} from '@mui/material';
import {
  QrCode,
  Download,
  Print,
  Refresh
} from '@mui/icons-material';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';
import MainCard from '../../components/Card/MainCard';
import ApiService from '../../services/ApiService';
import { useAuth } from '../../hooks/useAuth';

const CodigosQR = () => {
  // ✅ Hook de notificaciones unificado
  const { showSuccess, showError } = useNotification();
  const { user } = useAuth();
  const [estudiantes, setEstudiantes] = useState([]);
  const [loading, setLoading] = useState(true);
  // ❌ ELIMINADO: Estado local de error (ahora usa showError)
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [generatingQR, setGeneratingQR] = useState(false);

  useEffect(() => {
    fetchEstudiantes();
  }, []);

  const fetchEstudiantes = async () => {
    try {
      setLoading(true);
      
      console.log('🔍 Fetching students QR status...');
      const response = await ApiService.getStudentsQRStatus();
      console.log('✅ Students QR status response:', response);
      
      setEstudiantes(response.data || []);
      
    } catch (error) {
      console.error('❌ Error cargando estudiantes:', error);
      showError('Error al cargar estudiantes: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (estudiante) => {
    try {
      setGeneratingQR(true);
      
      console.log('🔍 Generating QR for student:', estudiante.id);
      const response = await ApiService.generateQR(estudiante.id);
      console.log('✅ QR generation response:', response);
      
      if (response.status === 'SUCCESS') {
        setQrDataUrl(response.data.qr_code);
        setSelectedStudent(response.data.estudiante);
        setQrDialogOpen(true);
        
        showSuccess(`Código QR generado para ${estudiante.nombre} ${estudiante.apellidos}`);
        
        // Actualizar la lista
        fetchEstudiantes();
      }
    } catch (error) {
      console.error('❌ Error al generar código QR:', error);
      const errorMsg = error.response?.data?.message || error.message;
      showError('Error al generar código QR: ' + errorMsg);
    } finally {
      setGeneratingQR(false);
    }
  };

  const downloadQRCode = () => {
    if (!qrDataUrl || !selectedStudent) return;

    const link = document.createElement('a');
    link.download = `QR_${selectedStudent.nombre}_${selectedStudent.apellidos}_${selectedStudent.matricula}.png`;
    link.href = qrDataUrl;
    link.click();
  };

  const printQRCode = () => {
    if (!qrDataUrl || !selectedStudent) return;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Código QR - ${selectedStudent.nombre} ${selectedStudent.apellidos}</title>
          <style>
            body { 
              font-family: Arial, sans-serif; 
              text-align: center; 
              padding: 20px; 
            }
            .qr-container { 
              border: 2px solid #333; 
              padding: 20px; 
              margin: 20px auto; 
              width: fit-content; 
            }
            .student-info { 
              margin: 10px 0; 
            }
            .student-name { 
              font-size: 18px; 
              font-weight: bold; 
            }
            .student-details { 
              font-size: 14px; 
              color: #666; 
            }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <h2>Código QR Estudiantil</h2>
            <img src="${qrDataUrl}" alt="Código QR" />
            <div class="student-info">
              <div class="student-name">${selectedStudent.nombre} ${selectedStudent.apellidos}</div>
              <div class="student-details">Matrícula: ${selectedStudent.matricula}</div>
              <div class="student-details">Grado: ${selectedStudent.grado} - Jornada: ${selectedStudent.jornada}</div>
              <div class="student-details">Código QR: ${selectedStudent.codigo_qr}</div>
            </div>
            <p style="font-size: 12px; color: #888;">
              Generado el ${new Date().toLocaleDateString('es-ES')} a las ${new Date().toLocaleTimeString('es-ES')}
            </p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const generateNewQRCode = async (estudianteId) => {
    try {
      let endpoint;
      
      if (user?.rol === 'admin') {
        // Para admin usar la ruta directa de estudiantes para QR
        endpoint = `/estudiantes/qr/generate/${estudianteId}`;
      } else {
        // Para secretary usar la ruta específica de secretary
        endpoint = `/secretary/qr/generate/${estudianteId}`;
      }
      
      const response = await ApiService.post(endpoint);

      if (response.data) {
        fetchEstudiantes(); // Recargar la lista
        showSuccess('Código QR generado exitosamente');
      } else {
        showError('Error al generar nuevo código QR');
      }
    } catch (error) {
      console.error('Error:', error);
      showError('Error al generar nuevo código QR');
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <MainCard title="Códigos QR Estudiantiles">
      <Box sx={{ p: 3 }}>
        {/* Información sobre códigos QR */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              ¿Qué son los códigos QR estudiantiles?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Los códigos QR permiten identificar rápidamente a los estudiantes mediante el escaneo 
              con dispositivos móviles. Cada código contiene información del estudiante como nombre, 
              matrícula, grado y código QR único.
            </Typography>
          </CardContent>
        </Card>

        {/* Estadísticas */}
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary">
                  {estudiantes.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Estudiantes
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="success.main">
                  {estudiantes.filter(e => e.codigo_qr).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Con Código QR
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="warning.main">
                  {estudiantes.filter(e => !e.codigo_qr).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sin Código QR
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Tabla de estudiantes */}
        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
          <TableContainer sx={{ maxHeight: 600 }}>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Estudiante</TableCell>
                  <TableCell>Matrícula</TableCell>
                  <TableCell>Grado</TableCell>
                  <TableCell>Jornada</TableCell>
                  <TableCell>Código QR</TableCell>
                  <TableCell>Estado QR</TableCell>
                  <TableCell align="center">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {estudiantes.map((estudiante) => (
                  <TableRow key={estudiante.id} hover>
                    <TableCell>
                      <Box>
                        <Typography variant="body2" fontWeight="medium">
                          {estudiante.nombre} {estudiante.apellidos}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{estudiante.matricula}</TableCell>
                    <TableCell>{estudiante.grado}</TableCell>
                    <TableCell>{estudiante.jornada}</TableCell>
                    <TableCell>
                      <Typography variant="body2" fontFamily="monospace">
                        {estudiante.codigo_qr || 'Sin código QR'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={estudiante.codigo_qr ? 'Disponible' : 'Pendiente'}
                        color={estudiante.codigo_qr ? 'success' : 'warning'}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Tooltip title="Generar código QR">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => generateQRCode(estudiante)}
                            disabled={!estudiante.codigo_qr || generatingQR}
                          >
                            <QrCode />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Generar nuevo código QR">
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => generateNewQRCode(estudiante.id)}
                          >
                            <Refresh />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        {/* Dialog para mostrar código QR */}
        <Dialog
          open={qrDialogOpen}
          onClose={() => setQrDialogOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            Código QR - {selectedStudent?.nombre} {selectedStudent?.apellidos}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ textAlign: 'center', p: 2 }}>
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Código QR"
                  style={{ maxWidth: '100%', height: 'auto' }}
                />
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                <strong>Matrícula:</strong> {selectedStudent?.matricula}<br />
                <strong>Grado:</strong> {selectedStudent?.grado}<br />
                <strong>Jornada:</strong> {selectedStudent?.jornada}<br />
                <strong>Código QR:</strong> {selectedStudent?.codigo_qr}
              </Typography>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setQrDialogOpen(false)}>
              Cerrar
            </Button>
            <Button onClick={downloadQRCode} startIcon={<Download />} variant="outlined">
              Descargar
            </Button>
            <Button onClick={printQRCode} startIcon={<Print />} variant="contained">
              Imprimir
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </MainCard>
  );
};

export default CodigosQR;
