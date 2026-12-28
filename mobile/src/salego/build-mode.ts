// Modo tienda: se activa solo al compilar para App Store o Google Play con
// EXPO_PUBLIC_SALEGO_STORE=true. Quita simulaciones, enlaces externos y textos de prueba.
// Beta abierta: EXPO_PUBLIC_SALEGO_OPEN=true. Web gratis para compartir, sin cuentas,
// comercios ni servidor propio: todo queda en el navegador de cada persona.
export const openBeta=process.env.EXPO_PUBLIC_SALEGO_OPEN==='true';
export const store=openBeta||process.env.EXPO_PUBLIC_SALEGO_STORE==='true';
export const unavailable='El acceso con cuenta no está disponible en este momento. Puedes seguir usando SaleGo sin cuenta.';
// Cuentas opcionales en la beta abierta. Solo se encienden con cuentas-beta.cmd, que exige
// indicar quién responde por los datos. La clave pública nunca está en el repositorio.
export const openAccounts=openBeta&&process.env.EXPO_PUBLIC_SALEGO_OPEN_ACCOUNTS==='true';
