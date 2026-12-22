@echo off
setlocal
cd /d "%~dp0" || exit /b 1
set "CLOUDFLARE_ACCOUNT_ID=9618ea2979a04d64f1f26e37f0f286f1"
set "WRANGLER_SEND_METRICS=false"
if /i "%~1"=="google" goto google
if /i "%~1"=="pruebas" goto pruebas
if /i "%~1"=="webhook" goto webhook
echo Usa configurar-empresas.cmd google o configurar-empresas.cmd pruebas
exit /b 1
:google
echo Cliente web de Google. Pega cada valor solo cuando Wrangler solicite Enter a secret value.
echo Primero el Client ID.
call npx --yes wrangler@4.176.0 secret put GOOGLE_CLIENT_ID --name salego-empresas-beta || exit /b 1
echo Ahora el Client Secret.
call npx --yes wrangler@4.176.0 secret put GOOGLE_CLIENT_SECRET --name salego-empresas-beta || exit /b 1
echo Verifica el acceso de Google en una ventana privada.
exit /b 0
:pruebas
echo Solo cuentas de prueba chilenas. Nunca uses tu vendedor real.
echo Primero pega el correo del comprador de prueba en el campo de Wrangler.
call npx --yes wrangler@4.176.0 secret put MP_TEST_BUYER_EMAIL --name salego-empresas-beta || exit /b 1
echo Ahora el Access Token del vendedor de prueba.
call npx --yes wrangler@4.176.0 secret put MP_TEST_SELLER_TOKEN --name salego-empresas-beta || exit /b 1
echo Abre Administracion y Suscripciones para probar.
exit /b 0
:webhook
echo Solo firma secreta de Webhooks de la aplicacion del vendedor de prueba.
call npx --yes wrangler@4.176.0 secret put MP_TEST_WEBHOOK_SECRET --name salego-empresas-beta || exit /b 1
exit /b 0
