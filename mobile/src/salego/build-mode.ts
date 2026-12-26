// Modo tienda: se activa solo al compilar para App Store o Google Play con
// EXPO_PUBLIC_SALEGO_STORE=true. Quita simulaciones, enlaces externos y textos de prueba.
export const store=process.env.EXPO_PUBLIC_SALEGO_STORE==='true';
export const unavailable='El acceso con cuenta no está disponible en este momento. Puedes seguir usando SaleGo sin cuenta.';
