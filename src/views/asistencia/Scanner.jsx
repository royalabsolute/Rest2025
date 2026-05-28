import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Alert,
  Button,
  Card,
  CardContent,
  Grid,
  Chip,
  Avatar,
  Divider,
  TextField,
  InputAdornment,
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
  TablePagination,
  IconButton,
  Tooltip,
  CircularProgress
} from '@mui/material';
import {
  QrCodeScanner as QrCodeScannerIcon,
  Person as PersonIcon,
  Check as CheckIcon,
  Close as CloseIcon,
  Search as SearchIcon,
  CameraAlt as CameraIcon,
  CheckCircle as CheckCircleIcon
} from '@mui/icons-material';
import jsQR from 'jsqr';
// ❌ ELIMINADO: react-toastify
// import { toast } from 'react-toastify';
// ✅ AGREGADO: Sistema unificado de notificaciones
import { useNotification } from '../../contexts/NotificationContext';

// import MainCard from 'components/Card/MainCard';
import ApiService from 'services/ApiService';
import { getProfilePhotoUrl } from 'utils/imageUtils';

const AsistenciaScanner = () => {
  // ✅ Hook con métodos especiales de QR
  const { showSuccess, showError, showWarning, showInfo, showQRSuccess, showQRDuplicate, showQRError, showAttendanceRegistered } = useNotification();

  // ✅ Refs para el scanner HTML5-QRCode (deben ir ANTES de los useEffects)
  const qrScannerRef = useRef(null);
  const scannerContainerRef = useRef(null);

  // Estados principales (deben ir ANTES de los useEffects)
  const [useCameraMode, setUseCameraMode] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [student, setStudent] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Estados para lista de estudiantes
  const [estudiantes, setEstudiantes] = useState([]);
  const [filteredEstudiantes, setFilteredEstudiantes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [asistenciasHoy, setAsistenciasHoy] = useState([]);

  // Estados para dialogo de confirmación
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Estados para procesamiento
  const [processingAttendance, setProcessingAttendance] = useState(false);
  const [_loadingAsistencias, setLoadingAsistencias] = useState(false);

  // Estado para debounce de escáner
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [lastScannedTime, setLastScannedTime] = useState(0);

  // Ref para buffer de escaneo físico
  const scannerBufferRef = useRef('');
  const lastKeyTimeRef = useRef(0);
  const processScannedCodeRef = useRef(null); // Ref para la función de procesamiento

  // Suprimir errores de canvas no críticos
  useEffect(() => {
    const originalError = console.error;
    console.error = (...args) => {
      if (
        typeof args[0] === 'string' && 
        (args[0].includes('Canvas') || 
         args[0].includes('willReadFrequently') || 
         args[0].includes('getContext'))
      ) {
        return; // Suprimir errores de canvas
      }
      originalError(...args);
    };

    return () => {
      console.error = originalError;
    };
  }, []);

  // ✅ useEffect para inicializar cámara con getUserMedia NATIVO (sin restricciones)
  useEffect(() => {
    let stream = null;
    let animationId = null;
    let isActive = true;

    const startCamera = async () => {
      if (!useCameraMode || !scannerContainerRef.current || qrScannerRef.current) {
        return;
      }

      setCameraLoading(true);
      setCameraError(null);

      try {
        // Crear elementos
        const video = document.createElement('video');
        video.setAttribute('playsinline', 'true');
        video.style.width = '100%';
        video.style.maxWidth = '500px';
        video.style.borderRadius = '8px';

        const canvas = document.createElement('canvas');
        const canvasContext = canvas.getContext('2d', { willReadFrequently: true });

        scannerContainerRef.current.innerHTML = '';
        scannerContainerRef.current.appendChild(video);

        // Solicitar acceso a la cámara - MÉTODO NATIVO
        const constraints = {
          video: {
            facingMode: { ideal: 'environment' }, // Preferir cámara trasera
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };

        console.log('📷 Solicitando acceso a cámara...');
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        video.srcObject = stream;
        await video.play();

        console.log('✅ Cámara iniciada');
        setCameraLoading(false);

        // Función para escanear QR continuamente
        const tick = () => {
          if (!isActive || !video || video.readyState !== video.HAVE_ENOUGH_DATA) {
            if (isActive) animationId = requestAnimationFrame(tick);
            return;
          }

          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          if (canvas.width > 0 && canvas.height > 0) {
            canvasContext.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = canvasContext.getImageData(0, 0, canvas.width, canvas.height);
            
            const code = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });

            if (code && code.data && processScannedCodeRef.current) {
              console.log('✅ QR detectado:', code.data);
              processScannedCodeRef.current(code.data);
            }
          }

          if (isActive) {
            animationId = requestAnimationFrame(tick);
          }
        };

        qrScannerRef.current = { video, stream, canvas };
        tick(); // Iniciar escaneo

      } catch (err) {
        console.error('❌ Error al acceder a cámara:', err);
        setCameraLoading(false);
        
        let errorMessage = 'No se pudo acceder a la cámara';
        
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          errorMessage = 'Permiso denegado. Por favor permite el acceso a la cámara en tu navegador.';
        } else if (err.name === 'NotFoundError') {
          errorMessage = 'No se encontró ninguna cámara en este dispositivo.';
        } else if (err.name === 'NotReadableError') {
          errorMessage = 'La cámara está siendo usada por otra aplicación.';
        } else if (err.name === 'OverconstrainedError') {
          errorMessage = 'No se pudo configurar la cámara con los parámetros solicitados.';
        } else if (err.name === 'TypeError') {
          errorMessage = 'Tu navegador no soporta acceso a cámara o necesitas usar HTTPS.';
        } else {
          errorMessage = `Error: ${err.message || 'Desconocido'}`;
        }
        
        setCameraError(errorMessage);
      }
    };

    if (useCameraMode) {
      startCamera();
    }

    // Cleanup
    return () => {
      isActive = false;
      
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
      
      if (stream) {
        stream.getTracks().forEach(track => {
          track.stop();
          console.log('🛑 Track detenido:', track.label);
        });
      }
      
      if (scannerContainerRef.current) {
        scannerContainerRef.current.innerHTML = '';
      }
      
      qrScannerRef.current = null;
      console.log('🛑 Cámara limpiada');
    };
  }, [useCameraMode]);

  // Referencias para otros componentes
  const inputRef = useRef(null);
  const loadingAsistenciasRef = useRef(false);
  const scanBufferRef = useRef(''); // Buffer para acumular caracteres del escáner
  const scanTimeoutRef = useRef(null); // Timeout para procesar el buffer

  // Crear un Set de IDs para verificación rápida de asistencia
  const attendanceIdsSet = useMemo(() => {
    return new Set(asistenciasHoy.map(asistencia => asistencia.estudiante_id));
  }, [asistenciasHoy]);

  const hasAttendanceToday = useCallback((estudianteId) => {
    return attendanceIdsSet.has(estudianteId);
  }, [attendanceIdsSet]);

  // Funciones de carga de datos
  const loadEstudiantes = useCallback(async () => {
    try {
      const response = await ApiService.getEstudiantes();
      if (response.status === 'SUCCESS') {
        setEstudiantes(response.data || []);
      }
    } catch (error) {
      console.error('Error cargando estudiantes:', error);
      showError('Error cargando lista de estudiantes'); // ✅ Migrado de toast.error
    }
  }, [showError]); // ✅ Agregado showError a dependencias

  const loadAsistenciasHoy = useCallback(async () => {
    if (loadingAsistenciasRef.current) return;

    try {
      loadingAsistenciasRef.current = true;
      setLoadingAsistencias(true);
      const response = await ApiService.getTodayAttendance();
      if (response.status === 'SUCCESS') {
        setAsistenciasHoy(response.data || []);
      }
    } catch (error) {
      console.error('Error cargando asistencias del día:', error);
    } finally {
      setLoadingAsistencias(false);
      loadingAsistenciasRef.current = false;
    }
  }, []); // Sin dependencias - usa ref en lugar de estado

  // Procesar código escaneado
  const processScannedCode = useCallback(async (codigo) => {
    // Detectar si el código parece corrupto ANTES del try
    const looksCorrupted = 
      codigo.includes('$') || 
      codigo.includes('Meta') || 
      codigo.includes('Shift') ||
      /[^A-Za-z0-9_-]/.test(codigo);
    
    try {
      const now = Date.now();
      
      // Validar que el código no esté vacío
      if (!codigo || codigo.trim().length === 0) {
        return;
      }
      
      // Limpiar el código: reemplazar caracteres problemáticos
      let cleanCode = codigo.trim()
        .replace(/\?/g, '_')
        .replace(/[^\w_-]/g, '_')
        .replace(/_+/g, '_')
        .toUpperCase();
      
      // Solo loguear si el código parece válido (sin spam de códigos corruptos)
      if (looksCorrupted) {
        console.warn('⚠️ Código posiblemente corrupto:', codigo, '→ Limpiado:', cleanCode);
      } else {
        console.log('✅ Procesando código válido:', cleanCode);
      }
      
      // Validación simple: solo longitud mínima
      // Los códigos válidos suelen tener al menos 8 caracteres
      if (cleanCode.length < 8) {
        // Ignorar códigos muy cortos sin mostrar error
        return;
      }
      
      // Debounce: evitar procesar el mismo código en menos de 3 segundos
      if (cleanCode === lastScannedCode && (now - lastScannedTime) < 3000) {
        return;
      }
      
      // Actualizar último código escaneado
      setLastScannedCode(cleanCode);
      setLastScannedTime(now);
      
      setError('');
      setSuccess('');
      setProcessingAttendance(true);

      const response = await ApiService.findStudentByCode(cleanCode);

      if (response.status === 'SUCCESS') {
        setStudent(response.data);
        
        // Limpiar mensajes de error previos
        setError('');
        
        // ✨ PASO 3: Usar notificaciones QR especiales con colores vibrantes
        if (looksCorrupted) {
          setSuccess('⚠️ Estudiante encontrado. Verifica que los datos sean correctos.');
          showQRSuccess( // 🟢 Verde neón para QR válido
            `${response.data.nombre} ${response.data.apellidos}`,
            '⚠️ QR Válido - Verificar Datos'
          );
        } else {
          setSuccess('¡Estudiante encontrado! Revisa los datos y confirma la asistencia.');
          showQRSuccess( // 🟢 Verde neón para QR válido
            `${response.data.nombre} ${response.data.apellidos} - ${response.data.grado}`,
            '✅ QR Válido'
          );
        }
      } else if (response.status === 'ALREADY_REGISTERED') {
        // ✨ PASO 3: Usar notificación especial de duplicado con shake
        showQRDuplicate( // 🟠 Naranja con animación shake
          `${response.data.nombre} ${response.data.apellidos} ya registró asistencia hoy`,
          `${response.data.nombre} ${response.data.apellidos} ya registró asistencia hoy`,
          '⚠️ Ya Registrado'
        );
        
        // Limpiar datos
        setTimeout(() => {
          setStudent(null);
          setError('');
          setSuccess('');
        }, 100);
      }
    } catch (error) {
      // Solo mostrar error si NO es 404 (código no encontrado)
      if (error.response?.status === 404) {
        // NO mostrar toast para 404, solo mensaje visual
        // (El backend ya intenta 3 niveles de búsqueda, si no encuentra es porque no existe)
        if (looksCorrupted) {
          setError('⚠️ Código QR corrupto o ilegible. Intenta escanear nuevamente.');
        } else {
          setError('Código QR no válido o estudiante no encontrado');
        }
        setTimeout(() => setError(''), 3000);
      } else {
        // ✨ PASO 3: Usar notificación de error QR con vibración
        const errorMessage = error.response?.data?.message || 'Código QR no reconocido';
        setError(errorMessage);
        showQRError(errorMessage, '❌ QR Inválido'); // 🔴 Rojo con vibración
      }
    } finally {
      setProcessingAttendance(false);
    }
  }, [lastScannedCode, lastScannedTime, showQRSuccess, showQRDuplicate, showQRError]); // ✨ Agregadas dependencias QR

  // Actualizar el ref cuando processScannedCode cambie
  useEffect(() => {
    processScannedCodeRef.current = processScannedCode;
  }, [processScannedCode]);

  // Cargar datos al montar el componente
  useEffect(() => {
    loadEstudiantes();
    loadAsistenciasHoy();
  }, [loadEstudiantes, loadAsistenciasHoy]);

  // Asegurar que el input HID esté enfocado cuando no se usa cámara
  useEffect(() => {
    if (!useCameraMode && inputRef.current) {
      const focusInput = () => {
        if (inputRef.current && document.activeElement !== inputRef.current) {
          inputRef.current.focus();
          console.log('🎯 Input HID enfocado para escáner');
        }
      };

      // Enfocar inmediatamente
      focusInput();
      
      // Re-enfocar con intervalo para mantener el foco
      const focusInterval = setInterval(focusInput, 100);
      
      // Re-enfocar en eventos específicos
      const handleVisibilityChange = () => {
        if (!document.hidden) {
          setTimeout(focusInput, 100);
        }
      };
      
      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('focus', focusInput);
      
      return () => {
        clearInterval(focusInterval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('focus', focusInput);
      };
    }
  }, [useCameraMode]);

  // Manejar errores de promesas no manejadas del QR scanner
  useEffect(() => {
    const handleUnhandledRejection = (event) => {
      // Evitar mostrar errores del QR scanner en la consola
      if (event.reason?.message?.includes('Canvas') ||
          event.reason?.message?.includes('canvas') ||
          event.reason?.message?.includes('willReadFrequently') ||
          event.reason?.toString?.().includes('Error: A listener') ||
          event.reason?.toString?.().includes('scanner')) {
        event.preventDefault(); // Prevenir que aparezca en consola
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Listener global para capturar entrada del escáner
  useEffect(() => {
    if (!useCameraMode) {
      let scannerBuffer = '';
      let scannerTimeout;

      const handleGlobalKeyDown = (event) => {
        // Solo procesar si no estamos en un input/textarea activo (excepto nuestro input HID)
        const activeElement = document.activeElement;
        const isInputActive = activeElement && (
          (activeElement.tagName === 'INPUT' && activeElement !== inputRef.current) ||
          activeElement.tagName === 'TEXTAREA'
        );

        if (!isInputActive) {
          // Acumular caracteres del escáner
          if (event.key.length === 1) { // Solo caracteres normales
            // Limpiar caracteres problemáticos mientras se acumulan
            const cleanChar = event.key === '?' ? '_' : event.key;
            scannerBuffer += cleanChar;
            
            // Limpiar timeout anterior
            clearTimeout(scannerTimeout);
            
            // Procesar después de un breve delay
            scannerTimeout = setTimeout(() => {
              if (scannerBuffer.length >= 5) {
                processScannedCode(scannerBuffer);
              }
              scannerBuffer = '';
            }, 100);
          } else if (event.key === 'Enter' && scannerBuffer.length >= 5) {
            // Enter indica fin del escaneo
            clearTimeout(scannerTimeout);
            processScannedCode(scannerBuffer);
            scannerBuffer = '';
            event.preventDefault();
          }
        }
      };

      document.addEventListener('keydown', handleGlobalKeyDown);

      return () => {
        document.removeEventListener('keydown', handleGlobalKeyDown);
        clearTimeout(scannerTimeout);
        // Limpiar timeout del buffer del escáner HID
        if (scanTimeoutRef.current) {
          clearTimeout(scanTimeoutRef.current);
        }
      };
    }
  }, [useCameraMode, processScannedCode]);

  // Limpiar cámara al desmontar
  useEffect(() => {
    return () => {
      // Limpiar stream de la cámara al desmontar el componente
      if (useCameraMode) {
        navigator.mediaDevices?.getUserMedia?.({ video: true })
          .then(stream => {
            stream.getTracks().forEach(track => track.stop());
          })
          .catch(() => {}); // Ignorar errores de limpieza
      }
    };
  }, [useCameraMode]);

  // Manejar enfoque del input según el modo
  useEffect(() => {
    if (inputRef.current && !useCameraMode) {
      inputRef.current.focus();
    }
  }, [useCameraMode]);

  // Filtrar y ordenar estudiantes según búsqueda y prioridad
  useEffect(() => {
    const filtered = estudiantes.filter(est =>
      `${est.nombre} ${est.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      est.grado.toLowerCase().includes(searchTerm.toLowerCase()) ||
      est.jornada.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (est.matricula && est.matricula.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // Ordenar: primero los que NO han registrado asistencia
    const sorted = filtered.sort((a, b) => {
      const aHasAttendance = hasAttendanceToday(a.id);
      const bHasAttendance = hasAttendanceToday(b.id);

      // Si uno tiene asistencia y el otro no, priorizar el que no tiene
      if (aHasAttendance && !bHasAttendance) return 1;
      if (!aHasAttendance && bHasAttendance) return -1;

      // Si ambos tienen el mismo estado, ordenar alfabéticamente
      return `${a.nombre} ${a.apellidos}`.localeCompare(`${b.nombre} ${b.apellidos}`);
    });

    setFilteredEstudiantes(sorted);
    setPage(0);
  }, [searchTerm, estudiantes, attendanceIdsSet, hasAttendanceToday]);

  // Manejar escaneo HID (escáner externo de QR)
  const handleHIDScan = (event) => {
    // Limpiar caracteres problemáticos en tiempo real
    if (event.target.value) {
      event.target.value = event.target.value.replace(/\?/g, '_');
    }
    
    // Capturar cualquier tecla que no sea Enter
    if (event.key !== 'Enter') {
      // Acumular caracteres en el buffer SILENCIOSAMENTE
      scanBufferRef.current += event.key;
      
      // Limpiar timeout anterior
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
      }
      
      // Establecer nuevo timeout de 100ms
      scanTimeoutRef.current = setTimeout(() => {
        const bufferedCode = scanBufferRef.current.trim();
        
        // Solo procesar y loguear si parece un código válido
        if (bufferedCode.length >= 8 && !bufferedCode.includes('Meta') && !bufferedCode.includes('Shift')) {
          console.log('✅ Código detectado inmediatamente (HID Input):', bufferedCode);
          processScannedCode(bufferedCode);
        }
        
        // Limpiar buffer
        scanBufferRef.current = '';
        if (inputRef.current) {
          inputRef.current.value = '';
        }
      }, 100);
      
      return;
    }
    
    // Si presiona Enter, procesar inmediatamente
    if (event.key === 'Enter') {
      event.preventDefault();
      
      // Limpiar timeout si existe
      if (scanTimeoutRef.current) {
        clearTimeout(scanTimeoutRef.current);
        scanTimeoutRef.current = null;
      }
      
      // Combinar buffer + valor del input
      let codigo = scanBufferRef.current + event.target.value.trim();
      codigo = codigo.replace(/\?/g, '_').trim();
      
      console.log('🔍 Código escaneado (HID) con Enter:', codigo);
      
      // Limpiar todo
      scanBufferRef.current = '';
      event.target.value = '';
      
      // Procesar si tiene longitud suficiente
      if (codigo.length >= 8) {
        processScannedCode(codigo);
      }
    }
  };

  // Manejar input directo del escáner
  const handleHIDInput = (event) => {
    // Limpiar el valor inmediatamente cuando se detecta input
    if (event.target.value) {
      const cleanValue = event.target.value.replace(/\?/g, '_');
      if (cleanValue !== event.target.value) {
        event.target.value = cleanValue;
      }
    }
    
    console.log('📝 Input detectado:', {
      type: event.type,
      value: event.target.value,
      length: event.target.value.length,
      timestamp: new Date().toISOString(),
      inputType: event.inputType || 'unknown'
    });
    
    // Capturar cualquier valor que tenga longitud suficiente
    let value = event.target.value.trim();
    
    // Limpiar caracteres problemáticos del escáner
    value = value.replace(/\?/g, '_');
    
    if (value.length >= 5) { // Reducir el mínimo para capturar más códigos
      // Procesar inmediatamente si parece un código QR válido
      if (value.includes('QR_EST_') || value.includes('QR?EST?') || value.length >= 10) {
        console.log('🔍 Código detectado inmediatamente (HID Input):', value);
        event.target.value = '';
        processScannedCode(value);
      } else {
        // Para otros códigos, esperar un poco más
        setTimeout(() => {
          let currentValue = event.target.value.trim().replace(/\?/g, '_');
          if (currentValue === value) {
            console.log('🔍 Código completo detectado (HID Input):', value);
            event.target.value = '';
            processScannedCode(value);
          }
        }, 50); // Reducir el tiempo de espera
      }
    }
  };

  // Manejar escaneo QR (cámara)
  const handleQRScan = (data) => {
    if (data && data !== student?.codigo_qr) {
      console.log('🔍 Código QR escaneado (cámara):', data);
      processScannedCode(data);
    }
  };

  const handleCameraError = (error) => {
    // Evitar mostrar errores comunes que no afectan la funcionalidad
    if (error?.message?.includes('Canvas') || 
        error?.message?.includes('canvas') ||
        error?.message?.includes('willReadFrequently') ||
        error?.message?.includes('CanvasRenderingContext2D') ||
        error?.message?.includes('getContext') ||
        error?.toString?.().includes('Error: A listener')) {
      return; // Ignorar errores de canvas y listeners que son normales
    }

    let errorMessage = 'Error al acceder a la cámara';

    if (error?.name === 'NotAllowedError') {
      errorMessage = 'Permiso de cámara denegado. Por favor, permite el acceso a la cámara.';
    } else if (error?.name === 'NotFoundError') {
      errorMessage = 'No se encontró ninguna cámara disponible.';
    } else if (error?.name === 'NotReadableError') {
      errorMessage = 'La cámara está siendo usada por otra aplicación.';
    } else if (error?.message && 
               !error.message.includes('willReadFrequently') && 
               !error.message.includes('Canvas') &&
               !error.message.includes('canvas')) {
      errorMessage = `Error de cámara: ${error.message}`;
    } else {
      return; // Ignorar otros errores menores
    }

    setCameraError(errorMessage);
    showError(errorMessage, '❌ Error de Cámara'); // ✅ Migrado de toast.error
  };

  const handleAcceptAttendance = async () => {
    if (!student) return;

    setProcessingAttendance(true);
    try {
      await ApiService.registrarAsistenciaEstudiante({
        estudiante_id: student.id,
        metodo_registro: useCameraMode ? 'camara' : 'escaner'
      });

      showAttendanceRegistered( // 🎊 QR-Specific Type: Blue confetti animation
        `Asistencia registrada para ${student.nombre} ${student.apellidos}`
      );

      // Agregar al estado local SOLO si no existe
      setAsistenciasHoy(prev => {
        const exists = prev.some(asistencia => asistencia.estudiante_id === student.id);
        if (!exists) {
          const nuevaAsistencia = {
            estudiante_id: student.id,
            fecha_registro: new Date().toISOString(),
            metodo_registro: useCameraMode ? 'camara' : 'escaner'
          };
          return [...prev, nuevaAsistencia];
        }
        return prev;
      });

      clearStudent();
      
      // Auto-limpiar el mensaje de éxito después de 3 segundos
      setTimeout(() => {
        setSuccess('');
      }, 3000);
    } catch (error) {
      console.error('Error registrando asistencia:', error);
      const errorMessage = error.response?.data?.message || 'Error registrando asistencia';

      if (errorMessage.includes('Ya existe un registro de asistencia para este día')) {
        showWarning( // ✅ Migrado de toast.warning
          `${student.nombre} ${student.apellidos} ya tiene asistencia registrada hoy`,
          '⚠️ Ya Registrado'
        );
        setError('Este estudiante ya tiene asistencia registrada para el día de hoy');
      } else {
        showError(errorMessage, '❌ Error'); // ✅ Migrado de toast.error
        setError(errorMessage);
      }
    } finally {
      setProcessingAttendance(false);
    }
  };

  const handleRejectAttendance = async () => {
    if (!student) return;

    // Mostrar diálogo de confirmación con motivo
    const motivo = prompt(
      `¿Por qué rechazas la entrada de ${student.nombre} ${student.apellidos}?\n\nEsto registrará el intento y bloqueará nuevos intentos hoy.`,
      'No cumple con los requisitos'
    );

    if (!motivo) {
      showInfo('Rechazo cancelado');
      return;
    }

    setProcessingAttendance(true);
    try {
      // Llamar al endpoint de rechazo
      await ApiService.rechazarAsistenciaEstudiante({
        estudiante_id: student.id,
        motivo_rechazo: motivo
      });

      showError(
        `Entrada RECHAZADA para ${student.nombre} ${student.apellidos}. No podrá volver a intentar hoy.`,
        '🚫 Entrada Rechazada'
      );

      clearStudent();
    } catch (error) {
      console.error('Error rechazando asistencia:', error);
      showError(
        error.response?.data?.message || 'Error al rechazar la asistencia'
      );
    } finally {
      setProcessingAttendance(false);
    }
  };

  const clearStudent = () => {
    setStudent(null);
    setError('');
    setSuccess('');
    setTimeout(() => {
      if (inputRef.current && !useCameraMode) inputRef.current.focus();
    }, 100);
  };

  const handleManualSelection = (studentData) => {
    setSelectedStudent(studentData);
    setConfirmDialog(true);
  };

  const handleConfirmManualAttendance = async () => {
    if (!selectedStudent) return;

    setProcessingAttendance(true);
    try {
      await ApiService.registrarAsistenciaEstudiante({
        estudiante_id: selectedStudent.id,
        metodo_registro: 'manual'
      });

      showAttendanceRegistered( // 🎊 QR-Specific Type: Blue confetti animation
        `Asistencia registrada para ${selectedStudent.nombre} ${selectedStudent.apellidos}`
      );

      // Agregar al estado local SOLO si no existe
      setAsistenciasHoy(prev => {
        const exists = prev.some(asistencia => asistencia.estudiante_id === selectedStudent.id);
        if (!exists) {
          const nuevaAsistencia = {
            estudiante_id: selectedStudent.id,
            fecha_registro: new Date().toISOString(),
            metodo_registro: 'manual'
          };
          return [...prev, nuevaAsistencia];
        }
        return prev;
      });

      setConfirmDialog(false);
      setSelectedStudent(null);
    } catch (error) {
      console.error('Error registrando asistencia:', error);

      // Verificar si es un error de duplicado de asistencia
      if (error.response?.data?.message) {
        const errorMessage = error.response.data.message.toLowerCase();
        if (errorMessage.includes('ya registró asistencia') || errorMessage.includes('duplicada')) {
          showWarning( // ✅ Migrado de toast.warning
            `${selectedStudent.nombre} ${selectedStudent.apellidos} ya registró asistencia hoy`,
            '⚠️ Ya Registrado'
          );
        } else {
          showError(error.response.data.message, '❌ Error'); // ✅ Migrado de toast.error
        }
      } else {
        showError('Error registrando asistencia. Intente nuevamente.', '❌ Error'); // ✅ Migrado de toast.error
      }
    } finally {
      setProcessingAttendance(false);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Input oculto para escáner HID */}
      {!useCameraMode && (
        <input
          ref={inputRef}
          type="text"
          onKeyDown={handleHIDScan}
          onKeyPress={(e) => {
            // Interceptar y reemplazar ? por _ en tiempo real
            if (e.key === '?') {
              e.preventDefault();
              e.target.value += '_';
              console.log('🔧 Reemplazado ? por _ en tiempo real');
            }
          }}
          onInput={handleHIDInput}
          onChange={() => {}} // Evitar warnings
          onFocus={() => console.log('🎯 Input HID enfocado')}
          onBlur={() => {
            console.log('❌ Input HID perdió foco');
            // Re-enfocar inmediatamente si no se está usando cámara
            if (!useCameraMode) {
              setTimeout(() => {
                if (inputRef.current) {
                  inputRef.current.focus();
                }
              }, 10);
            }
          }}
          style={{
            position: 'fixed',
            top: '-1000px',
            left: '-1000px',
            opacity: 0,
            width: '1px',
            height: '1px',
            border: 'none',
            outline: 'none',
            pointerEvents: 'none',
            zIndex: -1
          }}
          autoFocus
          tabIndex={-1}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck="false"
        />
      )}

      <Typography variant="h4" gutterBottom>
        Escáner de Asistencia
      </Typography>
      <Typography variant="body2" color="textSecondary" gutterBottom>
        Escanee el código QR del estudiante o búsquelo manualmente
      </Typography>
      
      {/* Indicador de estado del escáner */}
      {!useCameraMode && (
        <Box sx={{ 
          mb: 2, 
          p: 1, 
          backgroundColor: 'success.light', 
          borderRadius: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          <CheckCircleIcon color="success" />
          <Typography variant="body2" color="success.dark">
            Escáner HID listo - Use su escáner físico de códigos QR
          </Typography>
        </Box>
      )}

      {/* Fila superior: Widget de datos del estudiante y Scanner */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {/* Widget izquierdo: Datos del estudiante */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: 450 }}>
            <CardContent sx={{ 
              minHeight: 400, 
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              padding: 1
            }}>
              <Typography variant="h6" gutterBottom textAlign="center">
                Datos del Estudiante
              </Typography>
              {student ? (
                <Box display="flex" flexDirection="column" alignItems="center" sx={{ height: '100%' }}>
                  {/* Foto prominente del estudiante */}
                  <Box sx={{ mb: 2 }}>
                    <Avatar
                      src={getProfilePhotoUrl(student.foto_perfil) || student.foto_url}
                      sx={{ 
                        width: 180, 
                        height: 180, 
                        border: '4px solid',
                        borderColor: 'primary.main',
                        boxShadow: 3
                      }}
                    >
                      <PersonIcon sx={{ fontSize: 90 }} />
                    </Avatar>
                  </Box>

                  {/* Datos del estudiante */}
                  <Box textAlign="center" sx={{ mb: 2 }}>
                    <Typography variant="h5" fontWeight="bold" sx={{ mb: 1 }}>
                      {student.nombre} {student.apellidos}
                    </Typography>
                    <Typography variant="h6" color="primary" sx={{ mb: 1 }}>
                      Matrícula: {student.matricula}
                    </Typography>
                    <Chip
                      label={`${student.grado} - ${student.jornada}`}
                      color="primary"
                      size="medium"
                      sx={{ fontSize: '1rem', px: 2, py: 1 }}
                    />
                  </Box>

                  {/* Botones de acción */}
                  <Box display="flex" gap={2} justifyContent="center" sx={{ mt: 'auto' }}>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<CheckIcon />}
                      onClick={handleAcceptAttendance}
                      disabled={processingAttendance}
                      size="large"
                      sx={{ px: 3, py: 1.5, fontSize: '1.1rem' }}
                    >
                      {processingAttendance ? 'Registrando...' : 'ACEPTAR'}
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      startIcon={<CloseIcon />}
                      onClick={handleRejectAttendance}
                      disabled={processingAttendance}
                      size="large"
                      sx={{ px: 3, py: 1.5, fontSize: '1.1rem' }}
                    >
                      RECHAZAR
                    </Button>
                  </Box>

                  {success && (
                    <Alert severity="success" sx={{ mt: 2, width: '100%' }}>
                      {success}
                    </Alert>
                  )}
                </Box>
              ) : (
                <Box
                  display="flex"
                  flexDirection="column"
                  alignItems="center"
                  justifyContent="center"
                  sx={{ flexGrow: 1, minHeight: 350 }}
                >
                  <QrCodeScannerIcon sx={{ fontSize: 80, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h6" color="textSecondary" textAlign="center">
                    Esperando Escaneo
                  </Typography>
                  <Typography variant="body2" color="textSecondary" textAlign="center">
                    Los datos del estudiante aparecerán aquí
                  </Typography>

                  {error && (
                    <Alert 
                      severity="warning" 
                      sx={{ 
                        mt: 2, 
                        width: '100%', 
                        animation: 'fadeIn 0.3s ease-in-out'
                      }}
                      onClose={() => setError('')}
                    >
                      {error}
                    </Alert>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Widget derecho: Control del Escáner */}
        <Grid item xs={12} md={6}>
          <Card sx={{ height: 450 }}>
            <CardContent sx={{ 
              minHeight: 400, 
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <Typography variant="h6" gutterBottom>
                Control del Escáner
              </Typography>
              {/* Botones de modo */}
              <Box display="flex" gap={2} sx={{ mb: 3 }}>
                <Button
                  variant={!useCameraMode ? "contained" : "outlined"}
                  startIcon={<QrCodeScannerIcon />}
                  onClick={() => {
                    console.log('🔄 Cambiando a modo escáner HID');
                    setUseCameraMode(false);
                    setCameraError(null);
                    setError('');
                    setSuccess('');
                  }}
                  fullWidth
                >
                  Escáner HID
                </Button>
                <Button
                  variant={useCameraMode ? "contained" : "outlined"}
                  startIcon={cameraLoading ? <CircularProgress size={20} /> : <CameraIcon />}
                  onClick={() => {
                    console.log('🔄 Cambiando a modo cámara');
                    try {
                      setCameraLoading(true);
                      setCameraError(null);
                      setError('');
                      setSuccess('');
                      setUseCameraMode(true);
                      // El loading se quitará cuando la cámara se active correctamente
                      setTimeout(() => setCameraLoading(false), 2000);
                    } catch (err) {
                      console.error('❌ Error al cambiar a modo cámara:', err);
                      setCameraError('Error al activar cámara');
                      setCameraLoading(false);
                    }
                  }}
                  disabled={cameraLoading}
                  fullWidth
                >
                  {cameraLoading ? 'Activando...' : 'Cámara'}
                </Button>
              </Box>

              {/* Área del escáner */}
              <Box
                sx={{
                  flexGrow: 1,
                  minHeight: 280,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px dashed',
                  borderColor: 'grey.300',
                  borderRadius: 2,
                  backgroundColor: 'grey.50'
                }}
              >
                {useCameraMode ? (
                  <Box sx={{ width: '100%', height: 280, position: 'relative' }}>
                    {cameraLoading && (
                      <Box
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: 'rgba(0, 0, 0, 0.1)',
                          zIndex: 2
                        }}
                      >
                        <Box textAlign="center">
                          <CircularProgress />
                          <Typography variant="body2" sx={{ mt: 1 }}>
                            Activando cámara...
                          </Typography>
                        </Box>
                      </Box>
                    )}
                    {/* ✅ Scanner HTML5-QRCode - Compatible con navegadores modernos y React 18 */}
                    <Box sx={{ width: '100%', minHeight: '280px' }}>
                      {cameraLoading && (
                        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '280px' }}>
                          <CircularProgress />
                        </Box>
                      )}
                      <div 
                        id="qr-reader-container" 
                        ref={scannerContainerRef}
                        style={{ 
                          width: '100%',
                          maxWidth: '500px',
                          margin: '0 auto',
                          borderRadius: '8px',
                          overflow: 'hidden'
                        }}
                      />
                    </Box>
                    {cameraError && (
                      <Typography variant="body2" color="error" sx={{ mt: 1, textAlign: 'center' }}>
                        {cameraError}
                      </Typography>
                    )}
                  </Box>
                ) : (
                  <Box 
                    textAlign="center"
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                      minHeight: 260
                    }}
                  >
                    <QrCodeScannerIcon sx={{ fontSize: 80, color: 'grey.400', mb: 2 }} />
                    <Typography variant="h6" color="textSecondary" gutterBottom>
                      Escáner Inactivo
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      Use el escáner de códigos para registrar
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Lista completa de estudiantes para registro manual */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Lista de Estudiantes - Registro Manual
          </Typography>
          {/* Buscador */}
          <TextField
            fullWidth
            label="Buscar estudiante"
            variant="outlined"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Nombre, grado, jornada o matrícula..."
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 3 }}
          />

          {/* Tabla de estudiantes */}
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Grado</TableCell>
                  <TableCell>Jornada</TableCell>
                  <TableCell>Matrícula</TableCell>
                  <TableCell align="center">Estado</TableCell>
                  <TableCell align="center">Acciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(Array.isArray(filteredEstudiantes) ? filteredEstudiantes : [])
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((estudiante) => (
                    <TableRow key={estudiante.id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center">
                          <Avatar
                            src={getProfilePhotoUrl(estudiante.foto_perfil) || estudiante.foto_url}
                            sx={{ width: 32, height: 32, mr: 2 }}
                          >
                            <PersonIcon />
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {estudiante.nombre} {estudiante.apellidos}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>{estudiante.grado}</TableCell>
                      <TableCell>{estudiante.jornada}</TableCell>
                      <TableCell>{estudiante.matricula}</TableCell>
                      <TableCell align="center">
                        {hasAttendanceToday(estudiante.id) ? (
                          <Chip
                            icon={<CheckCircleIcon />}
                            label="Asistió"
                            color="success"
                            size="small"
                            variant="filled"
                          />
                        ) : (
                          <Chip
                            label="Pendiente"
                            color="default"
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </TableCell>
                      <TableCell align="center">
                        {hasAttendanceToday(estudiante.id) ? (
                          <Tooltip title="Ya registró asistencia hoy">
                            <span>
                              <IconButton disabled>
                                <CheckCircleIcon color="success" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Registrar asistencia">
                            <IconButton
                              color="primary"
                              onClick={() => handleManualSelection(estudiante)}
                            >
                              <CheckIcon />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            rowsPerPageOptions={[5, 10, 25, 50]}
            component="div"
            count={Array.isArray(filteredEstudiantes) ? filteredEstudiantes.length : 0}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
            labelRowsPerPage="Filas por página:"
            labelDisplayedRows={({ from, to, count }) =>
              `${from}-${to} de ${count !== -1 ? count : `más de ${to}`}`
            }
          />
        </CardContent>
      </Card>

      {/* Dialog de confirmación para registro manual */}
      <Dialog
        open={confirmDialog}
        onClose={() => setConfirmDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Confirmar Asistencia Manual
        </DialogTitle>
        <DialogContent>
          {selectedStudent && (
            <Card sx={{ mt: 2 }}>
              <CardContent>
                {/* Imagen centrada más grande */}
                <Box display="flex" flexDirection="column" alignItems="center" sx={{ mb: 3 }}>
                  <Avatar
                    src={getProfilePhotoUrl(selectedStudent.foto_perfil) || selectedStudent.foto_url}
                    sx={{ width: 150, height: 150, mb: 2 }}
                  >
                    <PersonIcon sx={{ fontSize: 75 }} />
                  </Avatar>
                  <Typography variant="h5" textAlign="center">
                    {selectedStudent.nombre} {selectedStudent.apellidos}
                  </Typography>
                </Box>

                {/* Datos en grid */}
                <Box sx={{ mt: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">
                        <strong>Matrícula:</strong> {selectedStudent.matricula}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">
                        <strong>Grado:</strong> {selectedStudent.grado}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" color="textSecondary">
                        <strong>Jornada:</strong> {selectedStudent.jornada}
                      </Typography>
                    </Grid>
                  </Grid>
                </Box>

                <Divider sx={{ my: 2 }} />

                <Typography variant="body2" color="textSecondary" textAlign="center">
                  ¿Confirma que esta es la persona correcta para registrar la asistencia?
                </Typography>
              </CardContent>
            </Card>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog(false)}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmManualAttendance}
            disabled={processingAttendance}
            startIcon={<CheckIcon />}
          >
            {processingAttendance ? 'Registrando...' : 'Confirmar Asistencia'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AsistenciaScanner;
