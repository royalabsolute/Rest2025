@echo off
:: Ensure working directory is the folder of this script
cd /d "%~dp0"

:MENU
cls
echo ===================================================
echo     ORQUESTADOR - RESTAURANTE ESCOLAR
echo ===================================================
echo.
echo [1] Iniciar Proyecto (Limpieza Completa)
echo [2] Detener Todos los Servicios
echo [3] Configurar Firewall de Windows
echo [4] Salir
echo.
echo ===================================================
echo.

set "OPCION="
set /p OPCION="Seleccione una opcion [1-4]: "

if "%OPCION%"=="1" goto INICIAR
if "%OPCION%"=="2" goto DETENER
if "%OPCION%"=="3" goto FIREWALL
if "%OPCION%"=="4" goto SALIR

echo.
echo Opcion no valida. Intente de nuevo.
timeout /t 2 > nul
goto MENU

:INICIAR
cls
echo ===================================================
echo      1. INICIANDO PROYECTO (LIMPIEZA PREVIA)
echo ===================================================
echo.
echo Liberando puertos 5000 y 5173 de procesos zombis...

:: Kill processes on port 5173
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173"') do (
    taskkill /f /pid %%a >nul 2>&1
)

:: Kill processes on port 5000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5000"') do (
    taskkill /f /pid %%a >nul 2>&1
)

:: Clean generic node processes
taskkill /f /im node.exe >nul 2>&1

timeout /t 2 > nul
echo.
echo Puertos liberados exitosamente.
echo.
echo Levantando Backend...
start "Backend - API" cmd /k "cd /d "%~dp0backend" && npm run dev"
timeout /t 2 > nul

echo Levantando Frontend...
start "Frontend - Vite" cmd /k "cd /d "%~dp0" && npm run dev"
timeout /t 2 > nul

echo.
echo Proyecto iniciado exitosamente.
echo.
echo - Frontend Dashboard: http://localhost:5173
echo - Backend API Server: http://localhost:5000
echo.
echo Presione cualquier tecla para regresar al menu...
pause > nul
goto MENU

:DETENER
cls
echo ===================================================
echo             2. DETENIENDO TODOS LOS SERVICIOS
echo ===================================================
echo.
echo Deteniendo procesos y liberando puertos...

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173"') do (
    taskkill /f /pid %%a >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5000"') do (
    taskkill /f /pid %%a >nul 2>&1
)

taskkill /f /im node.exe >nul 2>&1

echo.
echo Todos los servicios han sido detenidos.
echo.
echo Presione cualquier tecla para regresar al menu...
pause > nul
goto MENU

:FIREWALL
cls
echo ===================================================
echo          3. CONFIGURAR FIREWALL DE WINDOWS
echo ===================================================
echo.
echo ADVERTENCIA: Requiere permisos de Administrador.
echo.
set "CONFIRM_FW="
set /p CONFIRM_FW="Desea aplicar las reglas del Firewall? [S/N]: "
if /i not "%CONFIRM_FW%"=="S" goto MENU

echo.
echo Creando reglas de entrada y salida...

netsh advfirewall firewall add rule name="Restaurante Escolar - Backend In" dir=in action=allow protocol=TCP localport=5000 >nul 2>&1
netsh advfirewall firewall add rule name="Restaurante Escolar - Backend Out" dir=out action=allow protocol=TCP localport=5000 >nul 2>&1
netsh advfirewall firewall add rule name="Restaurante Escolar - Frontend In" dir=in action=allow protocol=TCP localport=5173 >nul 2>&1
netsh advfirewall firewall add rule name="Restaurante Escolar - Frontend Out" dir=out action=allow protocol=TCP localport=5173 >nul 2>&1

echo.
echo Reglas de Firewall aplicadas.
echo.
echo Presione cualquier tecla para regresar al menu...
pause > nul
goto MENU

:SALIR
cls
echo Cerrando orquestador...
timeout /t 2 > nul
exit /b