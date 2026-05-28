// COMPONENTE SUPLENTES SIN ERRORES
// Versión simplificada sin DatePicker

import RegistroSuplentes from './Suplentes';
import { logger } from 'utils/logger';

const SuplenteWrapper = () => {
  logger.log('✅ COMPONENTE SUPLENTES SIN ERRORES CARGADO');
  logger.log('📅 Timestamp:', new Date().toLocaleString());
  return <RegistroSuplentes />;
};

export default SuplenteWrapper;
