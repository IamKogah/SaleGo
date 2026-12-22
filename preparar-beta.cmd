@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1 || goto missing
where npx >nul 2>&1 || goto missing
node -e "if (Number(process.versions.node.split('.')[0]) < 24) process.exit(1)"
if errorlevel 1 goto missing
set "mode=revisar"
if /i "%~1"=="conectar" set "mode=conectar"
if /i "%~1"=="local" set "mode=local"
if /i "%~1"=="crear" set "mode=crear"
if "%mode%"=="crear" echo Se va a crear o inicializar salego-empresas-pruebas en Cloudflare. Sin cobros ni despliegue.
node --test beta-access/memberships.test.mjs beta-access/demo-planes.test.mjs beta-access/prepare-d1.test.mjs
if errorlevel 1 exit /b 1
node beta-access/prepare-d1.mjs %mode%
exit /b %errorlevel%
:missing
echo Instala Node.js 24 o superior con npm y vuelve a abrir CMD.
exit /b 1
