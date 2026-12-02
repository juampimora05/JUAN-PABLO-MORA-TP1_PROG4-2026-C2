# Gran Sala — TP1 Programación IV (2026, 2.º cuatrimestre)

**Juan Pablo Mora** · Angular 22 + Supabase · Entrega: 03/12/2026

Aplicación de un cine: cartelera, compra de entradas con selección de butacas en tiempo real,
candy bar, pago simulado, entrada en PDF con QR, validación en la puerta, programa de puntos,
cancelaciones a crédito, lista de espera, panel de administración con reportes y notificaciones push.
Es una PWA instalable.

- **Concepto de diseño: "La cabina de proyección".** La cartelera es un proyector que pasa un rollo
  de película, cada función es una entrada de papel con su talón y las reseñas son "el libro de la sala".
  Sin emojis: todos los íconos son SVG propios.
- **Tipografías:** Bebas Neue (títulos), Inter (texto) y Caveat (escritura a mano), instaladas con
  `@fontsource` para que funcionen sin internet.

---

## Cómo correrlo

```bash
npm install
ng serve            # desarrollo en http://localhost:4200 (sin service worker)
ng build            # producción en dist/Gran-Sala/browser (con service worker y PWA)
```

La base de datos se arma ejecutando los scripts de `supabase/` **en orden** en el SQL Editor
(ver `supabase/LEEME.md`, ahí también está cómo configurar las notificaciones push).

### Roles

| Rol | Qué ve |
| --- | --- |
| `admin` | Todo el panel `/admin` y el validador |
| `empleado` | Solo el validador de entradas `/empleado` |
| `cliente` | Cartelera, compra y perfil (`/perfil`) |
| Invitado (sin cuenta) | Cartelera y compra con sus datos |

El rol se cambia desde **Admin → Roles**. Se pueden crear roles nuevos (por ejemplo "boletería"
con Reportes y Validar).

---

## Arquitectura

```
Navegador (Angular 22, PWA)
 ├─ Componentes standalone + signals (zoneless, OnPush por defecto)
 ├─ Servicios @Service()  ──► supabase-js ──► Supabase
 │                                             ├─ Auth (registro / login)
 │                                             ├─ PostgreSQL + RLS (reglas de negocio)
 │                                             ├─ Realtime (butacas y avisos en vivo)
 │                                             ├─ Storage (pósters)
 │                                             └─ Edge Function "notificar" (push)
 ├─ HttpClient + interceptor ──► Edge Functions (token + barra de carga)
 └─ Service worker (ngsw) ──► caché offline + notificaciones push
```

### Idea principal: las reglas viven en la base

Angular muestra y valida para que la experiencia sea buena, pero **todo lo importante lo controla
PostgreSQL**, porque desde el navegador cualquiera puede saltearse una validación de Angular:

- **RLS en todas las tablas**: cada usuario lee solo lo suyo; el admin, según los permisos de su rol
  (`tiene_permiso('reportes')`).
- **Funciones SQL atómicas (`security definer`)** para lo que no puede quedar a medias:
  `comprar_entradas` (butacas + candy + cupón + crédito + puntos + canje en una sola transacción;
  los precios los calcula la base), `cancelar_funcion` (todo a crédito o nada), `validar_compra`
  (QR de un solo uso), `programar_funciones` (asigna la sala sola).
- **Restricciones**: una butaca no se vende dos veces (`unique`), dos funciones no se pisan en la
  misma sala con 30 min de limpieza (`exclude using gist`), puntos y crédito nunca negativos.
- **Triggers** para el log de actividad: nadie lo escribe desde Angular, así no se puede olvidar ni falsificar.

### Rutas

| Ruta | Guard | Contenido |
| --- | --- | --- |
| `/` | — | Inicio (la sala con el telón) |
| `/auth/login`, `/auth/registro` | — | Ingreso y registro (fecha con selector propio) |
| `/home` | — | Cartelera "cabina de proyección", próximamente, más vendidas |
| `/pelicula/:id` | — | Detalle, tira de entradas, reseñas |
| `/comprar/:id` | — | Compra en 4 pasos (butacas, candy, pago, entrada) |
| `/perfil/...` | `logueadoGuard` | Entradas, ya vistas, listas de espera, puntos, crédito, propuestas |
| `/empleado` | `empleadoGuard` (permiso `validar`) | Validador con cámara o código manual |
| `/admin/...` | `adminGuard` + `permisoGuard(permiso)` en cada sección | Panel de administración |

Todas las páginas se cargan con **lazy loading** (`loadComponent` / `loadChildren`). Los parámetros
de la URL llegan como `input()` gracias a `withComponentInputBinding()`.

### Carpetas

```
src/app/
 ├─ components/
 │   ├─ compartidos/   icono, mensajes (reemplazo de alert), diálogo de confirmación (reemplazo
 │   │                 de confirm), selector-fecha (ControlValueAccessor), mapa-butacas,
 │   │                 estrellas, gráfico de barras, error-campo
 │   ├─ publico/       layout, cartelera, detalle, compra, campanita de avisos
 │   ├─ perfil/        layout con rutas hijas y sus secciones
 │   ├─ admin/         layout con rutas hijas: películas, salas, funciones, candy bar,
 │   │                 promociones, reportes, actividad, propuestas, roles
 │   └─ empleado/      validador de QR
 ├─ services/          un servicio por tema (todo el acceso a Supabase está acá)
 ├─ guards/            rol-guard.ts (por permiso), logueado-guard.ts
 ├─ interceptors/      funciones-interceptor.ts
 ├─ directivas/        imagen-respaldo, navegacion-teclado
 ├─ pipes/             duracion (166 -> "2 h 46 min")
 ├─ validadores/       validadores propios de formularios
 ├─ utilidades/        plantilla de la sala, fechas, precios, reglas de venta
 └─ interfaces/        tipos de cada tabla
supabase/
 ├─ 01..11-*.sql       scripts de la base (en orden)
 └─ functions/notificar/index.ts   Edge Function de notificaciones push
```

---

## Temas de la cursada que se usan

| Clase | Dónde |
| --- | --- |
| 01-02 Componentes, ruteo, bindeos | Toda la app; rutas hijas en admin y perfil; `input()`/`output()` |
| 03 Servicios e I/O | `services/`, componentes como `mapa-butacas` y `tira-entradas` |
| 04 Formularios reactivos | Registro, compra (pago), admin; validadores propios y de grupo; `FormArray` en combos; `ControlValueAccessor` en el selector de fecha |
| 05 Auth | Registro con metadata + trigger que crea el perfil; guards |
| 06 Base de datos, RLS, Realtime | Todo `supabase/`; butacas en tiempo real (`postgres_changes` + `presence`); campanita |
| 07 Storage | Pósters de películas (bucket `peliculas`) |
| 08 Directivas y pipes | `imagen-respaldo`, `navegacion-teclado` (con `host`), `duracion`, `date`, `currency` en es-AR |
| 09 Interceptors | `funciones-interceptor.ts`: token, `apikey`, barra de carga y errores |
| 09 PWA | `manifest.webmanifest`, íconos propios, `ngsw-config.json`, aviso de versión nueva |
| 10 Notificaciones | `SwPush` + tabla `suscripciones_push` + Edge Function con `web-push` |

---

## Decisiones técnicas

- **Signals en vez de detección de cambios manual.** Angular 22 es zoneless: los componentes se
  actualizan cuando cambia una señal, sin `ChangeDetectorRef`.
- **Sin `alert()` ni `confirm()`.** Avisos con el servicio `Mensajes` y confirmaciones con un
  diálogo propio que devuelve una promesa (`await confirmacion.preguntar(...)`).
- **Butacas en tiempo real.** Las vendidas llegan por `postgres_changes`; las que otro está
  eligiendo, por `presence`. Si dos compran la misma a la vez, la base rechaza la segunda (`unique`).
- **Lista de espera y estrenos sin cron.** El turno de 15 minutos guarda `vence_en`; cada vez que
  alguien abre la app, la base pasa los turnos vencidos y revisa qué estrenos salieron a la venta
  (`procesar_avisos`). Cron no es tema de la cursada.
- **Notificaciones.** Toda la app avisa insertando una fila en `notificaciones` (se ve en la
  campanita, en tiempo real). Un Database Webhook manda esa fila a la Edge Function, que la envía
  como push a los dispositivos del usuario.
- **Roles configurables.** Un rol es una lista de permisos; los guards y el menú preguntan por el
  permiso, no por el nombre del rol. La base impide quitarle permisos al admin, darle permisos al
  rol `cliente` o cambiarse el rol a uno mismo.
- **Librerías pesadas con `import()` dinámico** (jsPDF, lector de QR, Excel): se descargan
  recién cuando se usan.
- **Gráficos sin librería**: barras en HTML/CSS, fáciles de explicar y de adaptar al diseño.
- **Excel con `write-excel-file`** y no `xlsx` (SheetJS), que en npm tiene vulnerabilidades sin arreglo.

---

## Deploy

Vercel con `vercel.json`: todas las rutas sin extensión van a `index.html` (es una SPA) y el
`ngsw-worker.js` no se cachea, para que las actualizaciones lleguen. El service worker y las
notificaciones push necesitan HTTPS, que Vercel ya da.
