# Cuentas del bar

App móvil para llevar las cuentas de un bar separadas por persona.

- Un toque en un producto lo suma a la persona elegida; el botón − lo quita.
- Cada persona paga con Yape o tarjeta.
- "Cobradas" muestra lo cobrado, con totales por método de pago.
- "Carta" permite cambiar productos y precios.

Los datos se guardan primero en el navegador (localStorage), así que funciona sin internet.
Con sesión iniciada también se sincronizan con Supabase (tabla `registros`, función `sincronizar`):
cada usuario solo accede a sus filas, y los cambios hechos en dos dispositivos se combinan (`app/sync.ts`).
La app no tiene registro: los usuarios se crean en el panel de Supabase.

```
npm install
npm run dev
```
