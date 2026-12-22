@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1
if errorlevel 1 goto missing
node -e "if (Number(process.versions.node.split('.')[0]) < 24) process.exit(1)"
if errorlevel 1 goto missing
echo SaleGo - Prueba local sin cobros
node --test beta-access/memberships.test.mjs beta-access/demo-planes.test.mjs
if errorlevel 1 exit /b 1
if /i "%~1"=="guardar" (
  node beta-access/demo-planes.mjs --open --guardar
) else (
  node beta-access/demo-planes.mjs --open
)
exit /b %errorlevel%
:missing
echo Instala Node.js 24 o superior y vuelve a abrir CMD.
exit /b 1
