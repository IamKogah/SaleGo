@echo off
setlocal
title SaleGo - actualizar descuentos
cd /d "%~dp0" || exit /b 1
if /i "%~1"=="correr" echo SaleGo esta revisando los descuentos. Tarda unos minutos y la ventana se cierra sola.
node mobile/scripts/automatico.cjs %*
if not errorlevel 1 exit /b 0
if /i "%~1"=="correr" (
 echo.
 echo No se pudo actualizar. Copia lo de arriba en el chat de SaleGo y despues cierra esta ventana.
 pause
)
exit /b 1
