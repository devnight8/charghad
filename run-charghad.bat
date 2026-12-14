@echo off
setlocal
title Charghad Shop Launcher

set "PROJECT_DIR=%~dp0"
if "%PROJECT_DIR:~-1%"=="\" set "PROJECT_DIR=%PROJECT_DIR:~0,-1%"

if not exist "%PROJECT_DIR%\package.json" (
  echo Project folder was not found:
  echo %PROJECT_DIR%
  goto :FAILED
)

cd /d "%PROJECT_DIR%"

if exist "dev-logs\runtime\node_modules\node-win-x64\bin\node.exe" set "PATH=%PROJECT_DIR%\dev-logs\runtime\node_modules\node-win-x64\bin;%PROJECT_DIR%\dev-logs\runtime\node_modules\.bin;%PATH%"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 26 LTS, then try again.
  goto :FAILED
)
node -e "const [major,minor,patch]=process.versions.node.split('.').map(Number);process.exit(major>=26 || major===24 && minor>=15 || major===22 && (minor>22 || minor===22 && patch>=3) ? 0 : 1)"
if errorlevel 1 (
  echo Update to Node.js 26 LTS, then try again.
  goto :FAILED
)

where npm >nul 2>&1
if errorlevel 1 (
  echo npm was not found. Reinstall Node.js with npm, then try again.
  goto :FAILED
)

if not exist "node_modules" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 goto :FAILED
)

where docker >nul 2>&1
if errorlevel 1 (
  echo Docker Desktop is required. Install and start Docker Desktop, then try again.
  goto :FAILED
)

docker info >nul 2>&1
if errorlevel 1 (
  if not exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" (
    echo Docker Desktop was not found at its default installation path.
    start "" "https://www.docker.com/products/docker-desktop/"
    goto :FAILED
  )
  echo Starting Docker Desktop...
  start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
)

set "WAIT_COUNT=0"
:WAIT_DOCKER
docker info >nul 2>&1
if not errorlevel 1 goto :DOCKER_READY
set /a WAIT_COUNT+=1
if %WAIT_COUNT% geq 60 (
  echo Docker Desktop did not become ready in time.
  goto :FAILED
)
timeout /t 3 /nobreak >nul
goto :WAIT_DOCKER

:DOCKER_READY
echo Starting PostgreSQL and Redis...
docker compose up -d postgres redis
if errorlevel 1 goto :FAILED

set "WAIT_COUNT=0"
:WAIT_DATABASE
docker compose exec -T postgres pg_isready -U charghad -d charghad_shop >nul 2>&1
if not errorlevel 1 goto :DATABASE_READY
set /a WAIT_COUNT+=1
if %WAIT_COUNT% geq 60 (
  echo PostgreSQL did not become ready in time.
  goto :FAILED
)
timeout /t 2 /nobreak >nul
goto :WAIT_DATABASE

:DATABASE_READY
if not exist ".env" (
  echo The root .env file is missing. Restore the project environment file first.
  goto :FAILED
)

call npm run db:backup
if errorlevel 1 goto :FAILED
echo Preparing the database...
call npm run build:shared
if errorlevel 1 goto :FAILED
call npm run db:generate
if errorlevel 1 goto :FAILED
call npm exec --workspace=@charghad/api -- prisma db push
if errorlevel 1 goto :FAILED

call npm run db:import-magazine
if errorlevel 1 goto :FAILED

node -e "const {PrismaClient}=require('@prisma/client');require('dotenv/config');const {PrismaPg}=require('@prisma/adapter-pg');const p=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});p.product.count().then(n=>{console.log(n>0?'Existing catalog found; demo seed skipped.':'Catalog is empty; loading demo data.');process.exit(n>0?0:1)}).catch(e=>{console.error(e);process.exit(2)})"
if errorlevel 2 goto :FAILED
if errorlevel 1 (
  call npm run db:seed
  if errorlevel 1 goto :FAILED
)

powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'http://localhost:4000/api/v1/health' -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting the API...
  start "Charghad API" /D "%PROJECT_DIR%" cmd.exe /k "npm run dev:api"
)

powershell -NoProfile -Command "try { Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo Starting the web app...
  start "Charghad Web" /D "%PROJECT_DIR%" cmd.exe /k "npm run dev:web"
)

echo Waiting for the website and API...
powershell -NoProfile -Command "$deadline=(Get-Date).AddSeconds(180); do { try { $api=Invoke-WebRequest -Uri 'http://localhost:4000/api/v1/health' -UseBasicParsing -TimeoutSec 3; $web=Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 3; if ($api.StatusCode -eq 200 -and $web.StatusCode -eq 200) { exit 0 } } catch {}; Start-Sleep -Seconds 3 } while ((Get-Date) -lt $deadline); exit 1"
if errorlevel 1 (
  echo The services did not become ready. Check the API and Web terminal windows.
  goto :FAILED
)

echo.
echo Charghad Shop is running:
echo Web: http://localhost:3000
echo API: http://localhost:4000/api/v1
echo API Docs: http://localhost:4000/api/docs
start "" "http://localhost:3000"
echo.
echo Keep the API and Web terminal windows open while using the project.
pause
exit /b 0

:FAILED
echo.
echo Startup stopped. Read the message above, fix the issue, and run this file again.
pause
exit /b 1
