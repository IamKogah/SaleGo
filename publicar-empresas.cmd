@echo off
setlocal
cd /d "%~dp0" || exit /b 1
where node >nul 2>&1 || exit /b 1
node -e "if (Number(process.versions.node.split('.')[0]) < 24) process.exit(1)" || exit /b 1
if /i "%~1"=="verificar" (
  node beta-access/launch-companies.mjs verificar
  exit /b
)
set "mode=local"
if /i "%~1"=="consola" set "mode=consola"
if /i "%~1"=="publicar" set "mode=publicar"
node --test beta-access/companies.test.mjs beta-access/memberships.test.mjs beta-access/mobile-api.test.mjs beta-access/prepare-d1.test.mjs
if errorlevel 1 exit /b 1
node beta-access/launch-companies.mjs %mode%
exit /b %errorlevel%
