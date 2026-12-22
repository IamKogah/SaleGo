@echo off
setlocal
cd /d "%~dp0" || exit /b 1
echo SaleGo - Verificando la beta privada de Empresas
node -e "if(Number(process.versions.node.split('.')[0])<24){console.error('Se requiere Node 24 o superior.');process.exit(1)}"
if errorlevel 1 exit /b 1
node --check site\memberships.js || exit /b 1
call panel-empresas.cmd actualizar
if errorlevel 1 (
 echo Actualizacion sin confirmar. Revisa el mensaje anterior antes de repetir.
 exit /b 1
)
echo Beta: https://salego-empresas-beta.matiasmonza-m21.workers.dev/?beta
echo Panel: https://salego-empresas-beta.matiasmonza-m21.workers.dev/admin
