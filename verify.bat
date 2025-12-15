@echo off
REM Quick verification script for KARMA FX-T Platform

echo.
echo ============================================
echo KARMA FX-T - Quick Verification Script
echo ============================================
echo.

setlocal enabledelayedexpansion

REM Check if npm is installed
echo [1/5] Checking Node.js and npm...
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: npm not found. Please install Node.js from https://nodejs.org
    exit /b 1
)
echo ✓ Node.js and npm are installed
echo.

REM Check if node_modules exists
echo [2/5] Checking dependencies...
if not exist "node_modules" (
    echo Dependencies not found. Installing...
    call npm install
) else (
    echo ✓ Dependencies already installed
)
echo.

REM Check required files
echo [3/5] Checking project files...
set "files=API\node.js .env.example vercel.json package.json index.html community.html analysis.html inc-side-menu.js"
for %%F in (%files%) do (
    if not exist "%%F" (
        echo ERROR: Missing %%F
        exit /b 1
    )
)
echo ✓ All required files present
echo.

REM Check .env file (optional but recommended)
echo [4/5] Checking environment setup...
if not exist ".env" (
    echo ⓘ .env file not found. Copying from .env.example...
    copy .env.example .env
    echo ⓘ Please edit .env and add your API keys before starting the server
) else (
    echo ✓ .env file exists
)
echo.

REM Summary
echo [5/5] Verification complete!
echo.
echo ============================================
echo ✓ Project is ready for deployment
echo ============================================
echo.
echo NEXT STEPS:
echo.
echo 1. Local Development:
echo    npm start
echo    (Server will run on http://localhost:3000)
echo.
echo 2. Deploy to Vercel:
echo    vercel --prod
echo.
echo 3. Add Environment Variables in Vercel Dashboard:
echo    - NEWS_API_KEY
echo    - FMP_API_KEY
echo    - FOREX_API_KEY
echo    - CRYPTO_API_KEY
echo.
echo For more details, see:
echo   - DEPLOYMENT_GUIDE.md
echo   - PROJECT_COMPLETION_SUMMARY.md
echo.
pause
