@echo off
setlocal
title InvenTrack - Launcher

cd /d "%~dp0"

echo ==================================================
echo   InvenTrack - Starting All Services (Windows)
echo ==================================================
echo.

:: Check prerequisites
where php >nul 2>nul || (echo [ERROR] PHP not found in PATH. & pause & exit /b 1)
where python >nul 2>nul || (echo [ERROR] Python not found in PATH. & pause & exit /b 1)
where npm >nul 2>nul || (echo [ERROR] Node.js / npm not found in PATH. & pause & exit /b 1)

:: Setup Backend if needed
if not exist "backend\.env" (
    if exist "backend\.env.example" (
        echo [Setup] Creating backend\.env...
        copy "backend\.env.example" "backend\.env" >nul
    )
)

if not exist "backend\vendor" (
    echo [Setup] Installing backend PHP dependencies...
    pushd backend
    call composer install --no-interaction
    popd
)

if not exist "backend\database\database.sqlite" (
    echo [Setup] Creating SQLite database and running migrations + seeders...
    type nul > "backend\database\database.sqlite"
    pushd backend
    call php artisan key:generate --force
    call php artisan migrate --seed --force
    popd
)

:: Setup Frontend if needed
if not exist "frontend\node_modules" (
    echo [Setup] Installing frontend Node dependencies...
    pushd frontend
    call npm install
    popd
)

:: Start Backend (Port 8000)
echo [1/3] Starting Laravel Backend on http://127.0.0.1:8000 ...
start "InvenTrack Backend (8000)" cmd /k "cd /d "%~dp0backend" && php artisan serve --host=127.0.0.1 --port=8000"

:: Start AI Service (Port 5000)
echo [2/3] Starting Python AI Service on http://127.0.0.1:5000 ...
start "InvenTrack AI Service (5000)" cmd /k "cd /d "%~dp0ai_service" && python app.py"

:: Start Frontend (Port 3000)
echo [3/3] Starting Next.js Frontend on http://127.0.0.1:3000 ...
start "InvenTrack Frontend (3000)" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Waiting 5 seconds for servers to initialize...
timeout /t 5 /nobreak >nul
start "" http://127.0.0.1:3000

echo.
echo All services started!
echo  - Frontend:   http://127.0.0.1:3000
echo  - Backend:    http://127.0.0.1:8000
echo  - AI Service: http://127.0.0.1:5000
echo.
pause

