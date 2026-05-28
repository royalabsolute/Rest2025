import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box,
  Grid,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Collapse
} from '@mui/material';
import {
  QrCode2 as QrCodeIcon,
  Download as DownloadIcon,
  Person as PersonIcon,
  Palette as PaletteIcon,
  Gradient as GradientIcon,
  FormatColorFill as ColorFillIcon,
  Circle as CircleIcon,
  Waves as WavesIcon,
  FiberManualRecord as DotIcon,
  GridOn as GridIcon,
  BlockOutlined as NoneIcon,
  AutoAwesome as AutoAwesomeIcon,
  Brush as BrushIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon
} from '@mui/icons-material';
import QRCode from 'qrcode';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

import { useAuth } from 'hooks/useAuth';
import ApiService from 'services/ApiService';
import { getProfilePhotoUrl } from 'utils/imageUtils';
import { useNotification } from 'contexts/NotificationContext';

const GenerarQR = () => {
  const { user: _user } = useAuth();
  const carnetRef = useRef(null);
  const { showSuccess, showError, showInfo } = useNotification();
  
  const [studentData, setStudentData] = useState({
    nombre: '',
    apellidos: '',
    matricula: '',
    grado: '',
    jornada: '',
    qrCode: '',
    foto_perfil: ''
  });
  
  const [qrUrl, setQrUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [showDecorationPanel, setShowDecorationPanel] = useState(false);
  
  // Estados para personalización
  const [carnetConfig, setCarnetConfig] = useState({
    backgroundType: 'gradient',
    preset: 'purple',
    gradientStart: '#667eea',
    gradientEnd: '#764ba2',
    gradientAngle: 135,
    solidColor: '#667eea',
    textColor: '#ffffff',
    decorationStyle: 'circles',
    decorationOpacity: 0.1,
    decorationSize: 'medium'
  });

  const [dotPositions] = useState(() => 
    [...Array(20)].map(() => ({
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`
    }))
  );

  const getGradient = () => {
    if (carnetConfig.backgroundType === 'solid') {
      return carnetConfig.solidColor;
    } else if (carnetConfig.backgroundType === 'custom') {
      return `linear-gradient(${carnetConfig.gradientAngle}deg, ${carnetConfig.gradientStart}, ${carnetConfig.gradientEnd})`;
    } else {
      const gradients = {
        purple: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        blue: 'linear-gradient(135deg, #4A90E2 0%, #357ABD 100%)',
        green: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
        orange: 'linear-gradient(135deg, #f46b45 0%, #eea849 100%)',
        red: 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)',
        dark: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)',
        teal: 'linear-gradient(135deg, #06beb6 0%, #48b1bf 100%)',
        sunset: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)',
        ocean: 'linear-gradient(135deg, #2e3192 0%, #1bffff 100%)',
        forest: 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)',
        lavender: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
      };
      return gradients[carnetConfig.preset] || gradients.purple;
    }
  };

  const generateQRImage = useCallback(async (qrData) => {
    try {
      const qrDataUrl = await QRCode.toDataURL(qrData, {
        width: 400,
        margin: 2,
        color: {
          dark: '#1a237e',
          light: '#FFFFFF'
        },
        errorCorrectionLevel: 'H'
      });
      
      setQrUrl(qrDataUrl);
      
    } catch (error) {
      console.error('Error generating QR image:', error);
      showError('Error generando la imagen del código QR');
    }
  }, [showError]);

  const loadStudentProfile = useCallback(async () => {
    try {
      setLoading(true);
      const response = await ApiService.get('/students/my-profile');
      
      console.log('[GenerarQR] Student Profile for QR:', response);

      if (response.status === 'SUCCESS') {
        const profile = response.data;
        setStudentData({
          nombre: profile.nombre || '',
          apellidos: profile.apellidos || '',
          matricula: profile.matricula || '',
          grado: profile.grado || '',
          jornada: profile.jornada || '',
          qrCode: profile.codigo_qr || '',
          foto_perfil: profile.foto_perfil || ''
        });

        if (profile.codigo_qr) {
          await generateQRImage(profile.codigo_qr);
        }
      } else {
        showError('No se pudo cargar la información del estudiante');
      }
    } catch (error) {
      console.error('Error loading student profile:', error);
      showError('Error cargando la información del estudiante');
    } finally {
      setLoading(false);
    }
  }, [showError, generateQRImage]);

  useEffect(() => {
    loadStudentProfile();
  }, [loadStudentProfile]);

  const handleDownloadQR = () => {
    if (!qrUrl) {
      showError('No hay código QR disponible para descargar');
      return;
    }

    try {
      const link = document.createElement('a');
      link.download = `QR-${studentData.matricula}-${studentData.nombre}.png`;
      link.href = qrUrl;
      link.click();
      showSuccess('Código QR descargado exitosamente');
    } catch (error) {
      console.error('Error downloading QR:', error);
      showError('Error al descargar el código QR');
    }
  };

  const handleDownloadCard = async () => {
    if (!qrUrl || !carnetRef.current) {
      showError('No hay código QR disponible');
      return;
    }

    try {
      setGeneratingPdf(true);
      showInfo('Generando PDF del carnet...', 'Procesando');

      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(carnetRef.current, {
        scale: 4,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false,
        imageTimeout: 0,
        width: 600,
        height: 300,
        foreignObjectRendering: false,
        onclone: (clonedDoc) => {
          const clonedCarnet = clonedDoc.querySelector('[data-carnet-ref]');
          if (clonedCarnet) {
            clonedCarnet.style.transform = 'scale(1)';
          }
        }
      });

      const carnetWidth = 600;
      const carnetHeight = 300;
      const pdfWidth = carnetWidth * 0.264583;
      const pdfHeight = carnetHeight * 0.264583;

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [pdfHeight, pdfWidth]
      });

      const imgData = canvas.toDataURL('image/png', 1.0);
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, '', 'FAST');
      pdf.save(`Carnet-${studentData.matricula}-${studentData.nombre}.pdf`);

      showSuccess('Carnet descargado exitosamente como PDF');
    } catch (error) {
      console.error('Error generando PDF del carnet:', error);
      showError('Error al generar el PDF del carnet');
    } finally {
      setGeneratingPdf(false);
    }
  };

  const getDecorationSize = () => {
    const sizes = {
      small: { circle: '100px', blur: '25px' },
      medium: { circle: '150px', blur: '40px' },
      large: { circle: '200px', blur: '50px' }
    };
    return sizes[carnetConfig.decorationSize] || sizes.medium;
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress sx={{ color: '#4A90E2' }} />
        <Typography variant="h6" sx={{ ml: 2 }}>
          Cargando información...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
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
            <QrCodeIcon sx={{ fontSize: 40 }} />
          </Box>
          <Box>
            <Typography variant="h4" fontWeight="700" color="text.primary">
              Mi Carnet
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Tu carnet digital personalizado para el comedor escolar
            </Typography>
          </Box>
        </Box>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12} lg={4}>
          <Paper 
            elevation={0}
            sx={{ 
              p: 2,
              borderRadius: 3,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper'
            }}
          >
            <Box display="flex" alignItems="center" mb={2}>
              <PaletteIcon sx={{ fontSize: 22, mr: 1, color: '#667eea' }} />
              <Typography variant="h6" fontWeight="700" color="text.primary">
                Personalizar Colores
              </Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                Tipo de Fondo
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                <Button
                  variant={carnetConfig.backgroundType === 'gradient' ? 'contained' : 'outlined'}
                  onClick={() => setCarnetConfig({ ...carnetConfig, backgroundType: 'gradient' })}
                  startIcon={<GradientIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    flex: '1 1 auto',
                    borderRadius: 1.5,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '11px',
                    borderColor: '#667eea',
                    color: carnetConfig.backgroundType === 'gradient' ? 'white' : '#667eea',
                    bgcolor: carnetConfig.backgroundType === 'gradient' ? '#667eea' : 'transparent'
                  }}
                >
                  Gradiente
                </Button>
                <Button
                  variant={carnetConfig.backgroundType === 'custom' ? 'contained' : 'outlined'}
                  onClick={() => setCarnetConfig({ ...carnetConfig, backgroundType: 'custom' })}
                  startIcon={<AutoAwesomeIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    flex: '1 1 auto',
                    borderRadius: 1.5,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '11px',
                    borderColor: '#667eea',
                    color: carnetConfig.backgroundType === 'custom' ? 'white' : '#667eea',
                    bgcolor: carnetConfig.backgroundType === 'custom' ? '#667eea' : 'transparent'
                  }}
                >
                  Personalizado
                </Button>
                <Button
                  variant={carnetConfig.backgroundType === 'solid' ? 'contained' : 'outlined'}
                  onClick={() => setCarnetConfig({ ...carnetConfig, backgroundType: 'solid' })}
                  startIcon={<ColorFillIcon sx={{ fontSize: 16 }} />}
                  size="small"
                  sx={{
                    flex: '1 1 auto',
                    borderRadius: 1.5,
                    textTransform: 'none',
                    fontWeight: 600,
                    fontSize: '11px',
                    borderColor: '#667eea',
                    color: carnetConfig.backgroundType === 'solid' ? 'white' : '#667eea',
                    bgcolor: carnetConfig.backgroundType === 'solid' ? '#667eea' : 'transparent'
                  }}
                >
                  Sólido
                </Button>
              </Box>
            </Box>

            {carnetConfig.backgroundType === 'gradient' && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                  Selecciona un Gradiente
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
                  {[
                    { name: 'purple', gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', label: 'Morado' },
                    { name: 'blue', gradient: 'linear-gradient(135deg, #4A90E2 0%, #357ABD 100%)', label: 'Azul' },
                    { name: 'green', gradient: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', label: 'Verde' },
                    { name: 'orange', gradient: 'linear-gradient(135deg, #f46b45 0%, #eea849 100%)', label: 'Naranja' },
                    { name: 'red', gradient: 'linear-gradient(135deg, #eb3349 0%, #f45c43 100%)', label: 'Rojo' },
                    { name: 'dark', gradient: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)', label: 'Oscuro' },
                    { name: 'teal', gradient: 'linear-gradient(135deg, #06beb6 0%, #48b1bf 100%)', label: 'Turquesa' },
                    { name: 'sunset', gradient: 'linear-gradient(135deg, #ff512f 0%, #dd2476 100%)', label: 'Atardecer' },
                    { name: 'ocean', gradient: 'linear-gradient(135deg, #2e3192 0%, #1bffff 100%)', label: 'Océano' },
                    { name: 'forest', gradient: 'linear-gradient(135deg, #134e5e 0%, #71b280 100%)', label: 'Bosque' },
                    { name: 'lavender', gradient: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', label: 'Lavanda' }
                  ].map((color) => (
                    <Box
                      key={color.name}
                      onClick={() => setCarnetConfig({ ...carnetConfig, preset: color.name })}
                      sx={{
                        height: '48px',
                        background: color.gradient,
                        borderRadius: 1.5,
                        cursor: 'pointer',
                        border: carnetConfig.preset === color.name ? '3px solid' : '2px solid',
                        borderColor: carnetConfig.preset === color.name ? '#667eea' : 'divider',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        '&:hover': {
                          transform: 'scale(1.05)',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                        }
                      }}
                    >
                      <Typography variant="caption" fontWeight="700" fontSize="9px" color="white" sx={{ textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>
                        {color.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            )}

            {carnetConfig.backgroundType === 'custom' && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                  Crea tu Gradiente
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Box>
                    <Typography variant="caption" color="text.secondary" mb={0.5} display="block" fontSize="11px">
                      Color Inicial
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <input
                        type="color"
                        value={carnetConfig.gradientStart}
                        onChange={(e) => setCarnetConfig({ ...carnetConfig, gradientStart: e.target.value })}
                        style={{
                          width: '50px',
                          height: '40px',
                          border: '2px solid #ddd',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      />
                      <Typography variant="body2" fontFamily="monospace" fontWeight="600" fontSize="12px">
                        {carnetConfig.gradientStart}
                      </Typography>
                    </Box>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary" mb={0.5} display="block" fontSize="11px">
                      Color Final
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                      <input
                        type="color"
                        value={carnetConfig.gradientEnd}
                        onChange={(e) => setCarnetConfig({ ...carnetConfig, gradientEnd: e.target.value })}
                        style={{
                          width: '50px',
                          height: '40px',
                          border: '2px solid #ddd',
                          borderRadius: '6px',
                          cursor: 'pointer'
                        }}
                      />
                      <Typography variant="body2" fontFamily="monospace" fontWeight="600" fontSize="12px">
                        {carnetConfig.gradientEnd}
                      </Typography>
                    </Box>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary" mb={0.5} display="block" fontSize="11px">
                      Ángulo: {carnetConfig.gradientAngle}°
                    </Typography>
                    <input
                      type="range"
                      min="0"
                      max="360"
                      value={carnetConfig.gradientAngle}
                      onChange={(e) => setCarnetConfig({ ...carnetConfig, gradientAngle: parseInt(e.target.value) })}
                      style={{
                        width: '100%',
                        height: '6px',
                        borderRadius: '3px',
                        cursor: 'pointer'
                      }}
                    />
                  </Box>

                  <Box
                    sx={{
                      height: '60px',
                      borderRadius: 1.5,
                      background: getGradient(),
                      border: '2px solid',
                      borderColor: 'divider',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Typography variant="body2" fontWeight="700" fontSize="11px" color="white" sx={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)' }}>
                      Vista Previa
                    </Typography>
                  </Box>
                </Box>
              </Box>
            )}

            {carnetConfig.backgroundType === 'solid' && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                  Selecciona un Color
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                    <input
                      type="color"
                      value={carnetConfig.solidColor}
                      onChange={(e) => setCarnetConfig({ ...carnetConfig, solidColor: e.target.value })}
                      style={{
                        width: '60px',
                        height: '60px',
                        border: '3px solid #ddd',
                        borderRadius: '10px',
                        cursor: 'pointer'
                      }}
                    />
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" fontWeight="600" color="text.secondary" fontSize="11px">
                        Color Seleccionado:
                      </Typography>
                      <Typography variant="body1" fontFamily="monospace" fontWeight="700" fontSize="14px">
                        {carnetConfig.solidColor}
                      </Typography>
                    </Box>
                  </Box>

                  <Box>
                    <Typography variant="caption" color="text.secondary" mb={0.5} display="block" fontSize="11px">
                      Colores Rápidos:
                    </Typography>
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 0.8 }}>
                      {['#764ba2', '#357ABD', '#38ef7d', '#eea849', '#ff6a00', '#f45c43', '#34495e', '#48b1bf', '#5c6bc0', '#26c6da', '#ffa726', '#9ccc65'].map((color) => (
                        <Box
                          key={color}
                          onClick={() => setCarnetConfig({ ...carnetConfig, solidColor: color })}
                          sx={{
                            height: '32px',
                            bgcolor: color,
                            borderRadius: 1,
                            cursor: 'pointer',
                            border: carnetConfig.solidColor === color ? '3px solid #667eea' : '2px solid #ddd',
                            transition: 'all 0.2s ease',
                            '&:hover': {
                              transform: 'scale(1.1)',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                            }
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                </Box>
              </Box>
            )}

            <Box sx={{ mb: 2 }}>
              <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                Color de Texto
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="color"
                  value={carnetConfig.textColor}
                  onChange={(e) => setCarnetConfig({ ...carnetConfig, textColor: e.target.value })}
                  style={{
                    width: '50px',
                    height: '40px',
                    border: '2px solid #ddd',
                    borderRadius: '6px',
                    cursor: 'pointer'
                  }}
                />
                <Typography variant="body2" fontFamily="monospace" fontWeight="600" fontSize="12px">
                  {carnetConfig.textColor}
                </Typography>
                <Box sx={{ display: 'flex', gap: 0.5, ml: 'auto' }}>
                  <Button
                    size="small"
                    variant={carnetConfig.textColor === '#ffffff' ? 'contained' : 'outlined'}
                    onClick={() => setCarnetConfig({ ...carnetConfig, textColor: '#ffffff' })}
                    sx={{ textTransform: 'none', minWidth: '60px', fontSize: '11px' }}
                  >
                    Blanco
                  </Button>
                  <Button
                    size="small"
                    variant={carnetConfig.textColor === '#000000' ? 'contained' : 'outlined'}
                    onClick={() => setCarnetConfig({ ...carnetConfig, textColor: '#000000' })}
                    sx={{ textTransform: 'none', minWidth: '60px', fontSize: '11px' }}
                  >
                    Negro
                  </Button>
                </Box>
              </Box>
            </Box>

            <Box>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => setShowDecorationPanel(!showDecorationPanel)}
                endIcon={showDecorationPanel ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                startIcon={<BrushIcon />}
                sx={{
                  borderRadius: 1.5,
                  textTransform: 'none',
                  fontWeight: 600,
                  py: 1,
                  fontSize: '12px',
                  borderColor: '#667eea',
                  color: '#667eea',
                  '&:hover': {
                    borderColor: '#764ba2',
                    bgcolor: 'rgba(102, 126, 234, 0.05)'
                  }
                }}
              >
                Personalizar Decoraciones
              </Button>

              <Collapse in={showDecorationPanel}>
                <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(102, 126, 234, 0.05)', borderRadius: 1.5 }}>
                  <Typography variant="subtitle2" fontWeight="600" color="text.secondary" mb={1} fontSize="13px">
                    Estilo de Decoración
                  </Typography>
                  <Grid container spacing={1}>
                    {[
                      { value: 'circles', icon: CircleIcon, label: 'Círculos' },
                      { value: 'waves', icon: WavesIcon, label: 'Ondas' },
                      { value: 'dots', icon: DotIcon, label: 'Puntos' },
                      { value: 'grid', icon: GridIcon, label: 'Cuadrícula' },
                      { value: 'none', icon: NoneIcon, label: 'Ninguno' }
                    ].map((decoration) => {
                      const Icon = decoration.icon;
                      return (
                        <Grid item xs={6} key={decoration.value}>
                          <Button
                            fullWidth
                            variant={carnetConfig.decorationStyle === decoration.value ? 'contained' : 'outlined'}
                            onClick={() => setCarnetConfig({ ...carnetConfig, decorationStyle: decoration.value })}
                            startIcon={<Icon sx={{ fontSize: 16 }} />}
                            size="small"
                            sx={{
                              borderRadius: 1.5,
                              textTransform: 'none',
                              fontWeight: 600,
                              py: 0.8,
                              fontSize: '11px',
                              borderColor: '#667eea',
                              color: carnetConfig.decorationStyle === decoration.value ? 'white' : '#667eea',
                              bgcolor: carnetConfig.decorationStyle === decoration.value ? '#667eea' : 'transparent',
                              '&:hover': {
                                borderColor: '#764ba2'
                              }
                            }}
                          >
                            {decoration.label}
                          </Button>
                        </Grid>
                      );
                    })}
                  </Grid>

                  {carnetConfig.decorationStyle !== 'none' && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="caption" color="text.secondary" mb={0.5} display="block" fontSize="11px">
                        Opacidad: {(carnetConfig.decorationOpacity * 100).toFixed(0)}%
                      </Typography>
                      <input
                        type="range"
                        min="0"
                        max="0.3"
                        step="0.05"
                        value={carnetConfig.decorationOpacity}
                        onChange={(e) => setCarnetConfig({ ...carnetConfig, decorationOpacity: parseFloat(e.target.value) })}
                        style={{
                          width: '100%',
                          height: '6px',
                          borderRadius: '3px',
                          cursor: 'pointer'
                        }}
                      />
                    </Box>
                  )}

                  {carnetConfig.decorationStyle !== 'none' && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="caption" color="text.secondary" mb={1} display="block" fontSize="11px">
                        Tamaño de Decoración
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        {['small', 'medium', 'large'].map((size) => (
                          <Button
                            key={size}
                            size="small"
                            variant={carnetConfig.decorationSize === size ? 'contained' : 'outlined'}
                            onClick={() => setCarnetConfig({ ...carnetConfig, decorationSize: size })}
                            sx={{
                              flex: 1,
                              textTransform: 'capitalize',
                              fontSize: '10px',
                              py: 0.5,
                              borderColor: '#667eea',
                              color: carnetConfig.decorationSize === size ? 'white' : '#667eea',
                              bgcolor: carnetConfig.decorationSize === size ? '#667eea' : 'transparent'
                            }}
                          >
                            {size === 'small' ? 'Pequeño' : size === 'medium' ? 'Mediano' : 'Grande'}
                          </Button>
                        ))}
                      </Box>
                    </Box>
                  )}
                </Box>
              </Collapse>
            </Box>
          </Paper>
        </Grid>

        {qrUrl && (
          <Grid item xs={12} lg={8}>
              <Box 
                sx={{ 
                  display: 'flex', 
                  justifyContent: 'center',
                  mb: 3,
                  px: 2,
                  overflowX: 'auto'
                }}
              >
                <Box
                  ref={carnetRef}
                  data-carnet-ref="true"
                  sx={{
                    width: '600px',
                    minWidth: '600px',
                    height: '300px',
                    background: getGradient(),
                    borderRadius: '24px',
                    overflow: 'hidden',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                    position: 'relative',
                    transform: 'scale(1)',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.01)',
                      boxShadow: '0 25px 70px rgba(0,0,0,0.4)'
                    }
                  }}
                >
                  {carnetConfig.decorationStyle === 'circles' && (
                    <>
                      <Box sx={{ 
                        position: 'absolute', 
                        top: '-50px', 
                        right: '-50px', 
                        width: getDecorationSize().circle, 
                        height: getDecorationSize().circle, 
                        borderRadius: '50%', 
                        background: `rgba(255,255,255,${carnetConfig.decorationOpacity})`, 
                        filter: `blur(${getDecorationSize().blur})` 
                      }} />
                      <Box sx={{ 
                        position: 'absolute', 
                        bottom: '-30px', 
                        left: '-30px', 
                        width: '120px', 
                        height: '120px', 
                        borderRadius: '50%', 
                        background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.8})`, 
                        filter: `blur(30px)` 
                      }} />
                      <Box sx={{ 
                        position: 'absolute', 
                        top: '50%', 
                        left: '10%', 
                        width: '80px', 
                        height: '80px', 
                        borderRadius: '50%', 
                        background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.5})`, 
                        filter: `blur(25px)` 
                      }} />
                    </>
                  )}

                  {carnetConfig.decorationStyle === 'waves' && (
                    <>
                      <Box sx={{ 
                        position: 'absolute', 
                        top: '-40px', 
                        right: '-40px', 
                        width: '300px', 
                        height: '200px', 
                        borderRadius: '50%', 
                        background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.8})`, 
                        filter: `blur(50px)`, 
                        transform: 'rotate(-15deg)' 
                      }} />
                      <Box sx={{ 
                        position: 'absolute', 
                        bottom: '-50px', 
                        left: '-50px', 
                        width: '250px', 
                        height: '180px', 
                        borderRadius: '50%', 
                        background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.6})`, 
                        filter: `blur(45px)`, 
                        transform: 'rotate(20deg)' 
                      }} />
                    </>
                  )}

                  {carnetConfig.decorationStyle === 'dots' && (
                    <>
                      {dotPositions.map((pos, i) => (
                        <Box
                          key={i}
                          sx={{
                            position: 'absolute',
                            width: carnetConfig.decorationSize === 'small' ? '6px' : carnetConfig.decorationSize === 'large' ? '12px' : '8px',
                            height: carnetConfig.decorationSize === 'small' ? '6px' : carnetConfig.decorationSize === 'large' ? '12px' : '8px',
                            borderRadius: '50%',
                            background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 1.5})`,
                            top: pos.top,
                            left: pos.left
                          }}
                        />
                      ))}
                    </>
                  )}

                  {carnetConfig.decorationStyle === 'grid' && (
                    <>
                      {[...Array(10)].map((_, i) => (
                        <Box
                          key={`h-${i}`}
                          sx={{
                            position: 'absolute',
                            top: `${i * 10}%`,
                            left: 0,
                            width: '100%',
                            height: '1px',
                            background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.8})`,
                            opacity: 0.5
                          }}
                        />
                      ))}
                      {[...Array(20)].map((_, i) => (
                        <Box
                          key={`v-${i}`}
                          sx={{
                            position: 'absolute',
                            top: 0,
                            left: `${i * 5}%`,
                            width: '1px',
                            height: '100%',
                            background: `rgba(255,255,255,${carnetConfig.decorationOpacity * 0.8})`,
                            opacity: 0.5
                          }}
                        />
                      ))}
                    </>
                  )}

                  <Box
                    sx={{
                      position: 'relative',
                      zIndex: 1,
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      padding: '28px 36px'
                    }}
                  >
                    <Box sx={{ mb: 3, textAlign: 'center' }}>
                      <Typography 
                        variant="h5" 
                        fontWeight="700" 
                        fontSize="20px"
                        sx={{ 
                          color: carnetConfig.textColor,
                          letterSpacing: '1.5px',
                          textTransform: 'uppercase',
                          textShadow: carnetConfig.textColor === '#ffffff' ? '0 4px 12px rgba(0,0,0,0.3)' : '0 2px 8px rgba(255,255,255,0.5)'
                        }}
                      >
                        Carnet Comedor Escolar
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'row',
                        gap: '32px',
                        alignItems: 'flex-start',
                        flex: 1
                      }}
                    >
                      <Box
                        sx={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flex: '0 0 auto'
                        }}
                      >
                        <Box
                          sx={{
                            width: '130px',
                            height: '130px',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            border: '4px solid rgba(255,255,255,0.95)',
                            bgcolor: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
                            flexShrink: 0
                          }}
                        >
                          {studentData.foto_perfil ? (
                            <Box
                              component="img"
                              src={getProfilePhotoUrl(studentData.foto_perfil)}
                              alt={studentData.nombre}
                              sx={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          ) : (
                            <PersonIcon sx={{ fontSize: 75, color: '#999' }} />
                          )}
                        </Box>
                      </Box>

                      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '14px', justifyContent: 'center', alignItems: 'flex-start' }}>
                        <Box sx={{ textAlign: 'left' }}>
                          <Typography 
                            variant="h5" 
                            fontSize="22px" 
                            fontWeight="700" 
                            sx={{
                              color: carnetConfig.textColor,
                              lineHeight: 1.2,
                              textShadow: carnetConfig.textColor === '#ffffff' ? '0 2px 8px rgba(0,0,0,0.3)' : '0 2px 8px rgba(255,255,255,0.5)',
                              mb: 0.5
                            }}
                          >
                            {studentData.nombre} {studentData.apellidos}
                          </Typography>
                        </Box>

                        <Box 
                          sx={{ 
                            display: 'inline-flex',
                            alignItems: 'center',
                            bgcolor: carnetConfig.textColor === '#ffffff' ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.15)',
                            backdropFilter: 'blur(10px)',
                            px: 2.5,
                            py: 1,
                            borderRadius: '12px',
                            alignSelf: 'flex-start',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                          }}
                        >
                          <Typography 
                            variant="body1" 
                            fontSize="16px" 
                            fontWeight="700"
                            sx={{ 
                              color: carnetConfig.textColor,
                              fontFamily: 'monospace',
                              letterSpacing: '2px'
                            }}
                          >
                            {studentData.matricula}
                          </Typography>
                        </Box>

                        <Box sx={{ display: 'flex', gap: '24px', mt: 0.5, flexWrap: 'wrap', justifyContent: 'flex-start' }}>
                          <Box sx={{ textAlign: 'left' }}>
                            <Typography 
                              variant="caption" 
                              fontSize="11px" 
                              sx={{ 
                                color: carnetConfig.textColor === '#ffffff' ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)',
                                textTransform: 'uppercase',
                                letterSpacing: '0.8px',
                                fontWeight: 700
                              }}
                            >
                              Grado
                            </Typography>
                            <Typography 
                              variant="h6" 
                              fontSize="18px" 
                              fontWeight="700"
                              sx={{ color: carnetConfig.textColor, mt: 0.5 }}
                            >
                              {studentData.grado}
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'left' }}>
                            <Typography 
                              variant="caption" 
                              fontSize="11px" 
                              sx={{ 
                                color: carnetConfig.textColor === '#ffffff' ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)',
                                textTransform: 'uppercase',
                                letterSpacing: '0.8px',
                                fontWeight: 700
                              }}
                            >
                              Jornada
                            </Typography>
                            <Typography 
                              variant="h6" 
                              fontSize="18px" 
                              fontWeight="700"
                              sx={{ color: carnetConfig.textColor, mt: 0.5 }}
                            >
                              {studentData.jornada}
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flex: '0 0 auto'
                        }}
                      >
                        <Box
                          sx={{
                            bgcolor: 'white',
                            p: 2.5,
                            borderRadius: '20px',
                            boxShadow: '0 10px 30px rgba(0,0,0,0.4)'
                          }}
                        >
                          <Box
                            component="img"
                            src={qrUrl}
                            alt="QR"
                            sx={{
                              width: '130px',
                              height: '130px',
                              borderRadius: '10px'
                            }}
                          />
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              </Box>

            <Box sx={{ display: 'flex', flexDirection: 'row', gap: 3, mt: 3, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="outlined"
                onClick={handleDownloadCard}
                disabled={generatingPdf}
                startIcon={generatingPdf ? <CircularProgress size={20} /> : <DownloadIcon />}
                sx={{
                  borderColor: '#667eea',
                  color: '#667eea',
                  py: 1.5,
                  px: 4,
                  borderRadius: 2,
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '16px',
                  border: '2px solid',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  minWidth: '200px',
                  '&:hover': {
                    borderColor: '#764ba2',
                    bgcolor: 'rgba(102, 126, 234, 0.08)',
                    transform: 'translateY(-2px)',
                    boxShadow: '0 6px 16px rgba(102, 126, 234, 0.3)'
                  },
                  '&:disabled': {
                    borderColor: '#B8B8D1',
                    color: '#B8B8D1'
                  }
                }}
              >
                {generatingPdf ? 'Generando PDF...' : 'Descargar Carnet PDF'}
              </Button>

              <Button
                variant="outlined"
                onClick={handleDownloadQR}
                startIcon={<QrCodeIcon />}
                sx={{
                  borderColor: '#667eea',
                  color: '#667eea',
                  py: 1.5,
                  px: 4,
                  borderRadius: 2,
                  fontWeight: 700,
                  textTransform: 'none',
                  fontSize: '16px',
                  transition: 'all 0.3s ease',
                  minWidth: '200px',
                  '&:hover': {
                    borderColor: '#764ba2',
                    bgcolor: 'rgba(102, 126, 234, 0.05)',
                    transform: 'translateY(-2px)'
                  }
                }}
              >
                Solo QR
              </Button>
            </Box>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default GenerarQR;