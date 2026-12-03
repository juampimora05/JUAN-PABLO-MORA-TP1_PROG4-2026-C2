# Gran Sala

CUENTA ADMIN
Email: paredes@gmail.com
Contraseña: Paredes5!

Trabajo Práctico 1 de **Programación IV** (2026, 2.º cuatrimestre).

**Alumno:** Juan Pablo Mora
**Entrega:** 03/12/2026
**Deploy:**(https://juan-pablo-mora-tp-1-prog-4-2026-c2.vercel.app)

## De qué se trata

Gran Sala es la página de un cine. Se puede:

- ver la cartelera y el detalle de cada película;
- comprar entradas eligiendo las butacas, y sumar productos del candy;
- hacer la compra sin tener cuenta (como invitado);
- recibir la entrada en PDF con un código QR.

Los clientes con cuenta además tienen un perfil con:

- sus entradas;
- puntos para canjear;
- crédito por cancelaciones;
- lista de espera para funciones agotadas.

El administrador carga películas, salas y funciones, y tiene reportes, el registro de actividad y la gestión de roles. Los empleados validan las entradas escaneando el QR.

El diseño se llama **"La cabina de proyección"**: la idea es que la página parezca la sala de proyección de un cine viejo.

## Tecnologías

- **Angular 22** (signals, componentes standalone, formularios reactivos, guards, interceptor)
- **Supabase** (login, base de datos PostgreSQL, Storage para los pósters, Realtime y una Edge Function para las notificaciones)
- **jsPDF** y **qrcode** para la entrada en PDF
- **write-excel-file** para exportar reportes a Excel
- **Vercel** para el deploy

## Cómo correrlo

1. Clonar el repositorio e instalar las dependencias:

   ```bash
   npm install
   ```

2. Levantar el proyecto:

   ```bash
   ng serve
   ```

3. Abrir `http://localhost:4200`.

Los datos de conexión a Supabase están en `src/environments/environment.ts`.

## Base de datos

En la carpeta `supabase/` están los scripts SQL. Hay que ejecutarlos **en orden** (del `01` al `12`) en el SQL Editor de Supabase. En `supabase/LEEME.md` se explica cómo configurar las notificaciones push.

Todas las tablas tienen **RLS** (seguridad por filas). Cada usuario solo puede ver sus propios datos, y las compras, puntos y crédito solo se pueden modificar a través de funciones de la base. Así nadie puede hacer trampa desde el navegador.

## Usuarios y roles

| Rol | Qué puede hacer |
| --- | --- |
| Invitado | Ver la cartelera y comprar entradas |
| Cliente | Lo mismo que el invitado, más su perfil, puntos, reseñas y lista de espera |
| Empleado | Validar entradas y retiros del candy |
| Admin | Todo el panel de administración |

El admin puede crear roles nuevos y elegir qué permisos tiene cada uno.

## Estructura del proyecto

```
src/app/
  auth/          login y registro
  components/
    home/        cartelera
    publico/     detalle de película y compra
    perfil/      perfil del cliente
    admin/       panel del administrador
    empleado/    validación de entradas
    compartidos/ componentes que se usan en varios lados (selector de fecha, butacas, diálogos)
  services/      conexión con Supabase
  guards/        protección de rutas
  validadores/   validaciones de los formularios
  pipes/         pipes propios
supabase/        scripts SQL y la Edge Function
```
