@echo off
setlocal
title InvenTrack - Reset Database (Migrate Fresh & Seed)

cd /d "%~dp0"

echo ==================================================
echo   InvenTrack - Fresh Migration & Database Seed
echo ==================================================
echo.

:: Check PHP
where php >nul 2>nul || (echo [ERROR] PHP not found in PATH. & pause & exit /b 1)

:: Ensure .env and SQLite file exist
if not exist "backend\.env" (
    if exist "backend\.env.example" (
        echo [Setup] Creating backend\.env...
        copy "backend\.env.example" "backend\.env" >nul
    )
)

if not exist "backend\database\database.sqlite" (
    echo [Setup] Creating backend\database\database.sqlite...
    type nul > "backend\database\database.sqlite"
)

pushd backend
echo [1/3] Ensuring application key...
call php artisan key:generate --force

echo [2/3] Running fresh migrations and seeders...
call php artisan migrate:fresh --seed --force

echo [3/3] Clearing Laravel caches...
call php artisan optimize:clear
popd

echo.
echo ==================================================
echo   Database reset & seeded successfully!
echo   Admin: admin@inventory.com / password123
echo   Staff: staff@inventory.com / password123
echo ==================================================
echo.
pause

