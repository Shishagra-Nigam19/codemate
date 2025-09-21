@echo off
REM CodeMate Terminal Setup Script for Windows
REM This script sets up the development environment for CodeMate Terminal

setlocal enabledelayedexpansion

echo 🚀 Setting up CodeMate Terminal...

REM Check prerequisites
echo [INFO] Checking prerequisites...

REM Check Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python 3.8+ is required but not installed
    exit /b 1
) else (
    for /f "tokens=2" %%i in ('python --version') do set PYTHON_VERSION=%%i
    echo [SUCCESS] Python !PYTHON_VERSION! found
)

REM Check Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js 16+ is required but not installed
    exit /b 1
) else (
    for /f %%i in ('node --version') do set NODE_VERSION=%%i
    echo [SUCCESS] Node.js !NODE_VERSION! found
)

REM Check npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] npm is required but not installed
    exit /b 1
) else (
    for /f %%i in ('npm --version') do set NPM_VERSION=%%i
    echo [SUCCESS] npm !NPM_VERSION! found
)

REM Check Git
git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git is required but not installed
    exit /b 1
) else (
    echo [SUCCESS] Git found
)

echo [WARNING] Redis not checked - please ensure Redis is installed and running

REM Setup backend
echo [INFO] Setting up backend...
cd backend

REM Create virtual environment
if not exist "venv" (
    echo [INFO] Creating Python virtual environment...
    python -m venv venv
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Upgrade pip
echo [INFO] Upgrading pip...
python -m pip install --upgrade pip

REM Install dependencies
echo [INFO] Installing Python dependencies...
pip install -r requirements.txt

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo [INFO] Creating .env file...
    copy env.example .env
    echo [WARNING] Please edit backend\.env with your configuration
)

REM Initialize database
echo [INFO] Initializing database...
python -c "from app.database import init_db; init_db()" 2>nul || echo [WARNING] Database initialization failed - this is normal if dependencies are missing

cd ..
echo [SUCCESS] Backend setup completed

REM Setup frontend
echo [INFO] Setting up frontend...
cd frontend

REM Install dependencies
echo [INFO] Installing Node.js dependencies...
npm install

cd ..
echo [SUCCESS] Frontend setup completed

REM Create startup scripts
echo [INFO] Creating startup scripts...

REM Backend startup script
echo @echo off > start-backend.bat
echo cd backend >> start-backend.bat
echo call venv\Scripts\activate.bat >> start-backend.bat
echo python run.py >> start-backend.bat

REM Frontend startup script
echo @echo off > start-frontend.bat
echo cd frontend >> start-frontend.bat
echo npm start >> start-frontend.bat

REM Full startup script
echo @echo off > start-all.bat
echo echo Starting CodeMate Terminal... >> start-all.bat
echo echo. >> start-all.bat
echo echo Starting backend... >> start-all.bat
echo start "Backend" cmd /k "cd backend && call venv\Scripts\activate.bat && python run.py" >> start-all.bat
echo timeout /t 5 /nobreak ^>nul >> start-all.bat
echo echo Starting frontend... >> start-all.bat
echo start "Frontend" cmd /k "cd frontend && npm start" >> start-all.bat
echo echo. >> start-all.bat
echo echo CodeMate Terminal is starting... >> start-all.bat
echo echo Access the application at: >> start-all.bat
echo echo - Frontend: http://localhost:3000 >> start-all.bat
echo echo - Backend API: http://localhost:8000 >> start-all.bat
echo echo - API Docs: http://localhost:8000/docs >> start-all.bat
echo echo. >> start-all.bat
echo pause >> start-all.bat

echo [SUCCESS] Startup scripts created

echo.
echo 🎉 Setup completed successfully!
echo.
echo Next steps:
echo 1. Edit backend\.env with your configuration
echo 2. Start Redis server
echo 3. Run start-all.bat to start the application
echo.
echo Or start components individually:
echo - Backend: start-backend.bat
echo - Frontend: start-frontend.bat
echo.
echo Access the application at:
echo - Frontend: http://localhost:3000
echo - Backend API: http://localhost:8000
echo - API Docs: http://localhost:8000/docs
echo.
echo Happy coding! 🚀

pause
