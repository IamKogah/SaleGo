@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node -e "if(Number(process.versions.node.split('.')[0])<24)process.exit(1)" || exit /b 1
node mobile/scripts/revisar-carpeta.cjs
if errorlevel 1 exit /b 1
node --test beta-access/companies.test.mjs beta-access/company-admin.test.mjs beta-access/memberships.test.mjs beta-access/mobile-api.test.mjs beta-access/prepare-d1.test.mjs beta-access/web-app.test.mjs beta-access/usage.test.mjs
if errorlevel 1 exit /b 1
node mobile/scripts/traer-banco-chile.cjs
node mobile/scripts/traer-cencosud.cjs
node mobile/scripts/renovar-descuentos.cjs
if errorlevel 1 echo Se publica con los descuentos que ya estaban revisados.
node mobile/scripts/build-web.cjs
if errorlevel 1 exit /b 1
if /i "%~1"=="actualizar" (
 echo Actualizando solo salego-empresas-beta. Se agregan tablas sin borrar datos. Sin cobros.
 node beta-access/launch-companies.mjs actualizar
) else (
 node beta-access/launch-companies.mjs panel
)
set SALEGO_RESULT=%errorlevel%
node mobile/scripts/renovar-descuentos.cjs resumen
exit /b %SALEGO_RESULT%
