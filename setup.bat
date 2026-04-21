@echo off
REM Quick Start Script for Supply Chain AI
REM Run this to set up and start the application

setlocal enabledelayedexpansion

echo.
echo ========================================
echo Supply Chain AI - Quick Start
echo ========================================
echo.

REM Colors support (Windows 10+)
for /F %%A in ('copy /Z "%~f0" nul') do set "BS=%%A"

echo [1/4] Installing Backend Dependencies...
cd supply-chain-backend
call npm install
if errorlevel 1 (
    echo Error installing backend dependencies
    pause
    exit /b 1
)

echo.
echo [2/4] Setting up Database...
call npm run prisma:generate
call npm run prisma:migrate
call npm run seed
if errorlevel 1 (
    echo Warning: Database setup had issues, but continuing...
)

cd ..

echo.
echo [3/4] Installing Frontend Dependencies...
cd supply-chain-app
call npm install
if errorlevel 1 (
    echo Error installing frontend dependencies
    pause
    exit /b 1
)

cd ..

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next Steps:
echo.
echo 1. Open Terminal 1:
echo    cd supply-chain-backend
echo    npm run dev
echo.
echo 2. Open Terminal 2:
echo    cd supply-chain-app
echo    npm run dev
echo.
echo 3. Open Browser:
echo    http://localhost:5173
echo.
echo 4. Login with:
echo    Email: dhruv@test.com
echo    Password: 123456
echo.
echo For more info, see LOGIN_FIX.md
echo.
pause
