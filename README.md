# ReservApp

Plataforma fullstack (MERN) de reserva de actividades: talleres, excursiones, clases, tours gastronómicos, etc.

- **FrontOffice (público):** explorar el catálogo, buscar y filtrar, ver el detalle y los cupos disponibles.
- **Usuarios registrados:** reservar, cancelar reservas, guardar actividades en **favoritos**, editar su perfil y **publicar y gestionar sus propias actividades** ("Mis actividades"), con consulta de participantes.
- **BackOffice (admin):** administrar actividades, reservas y usuarios.

Proyecto final de **Aplicaciones Híbridas**: API REST en Node/Express (ES Modules) + SPA en React, en el mismo repositorio pero como aplicaciones independientes.

> **[Abrir ReservApp](https://reservapp-web.onrender.com)** · [Ver catálogo de actividades](https://reservapp-web.onrender.com/activities)
>
> **API pública:** [Consultar actividades](https://reservapp-api-tkk0.onrender.com/api/activities) · [Estado del servicio](https://reservapp-api-tkk0.onrender.com/api/health)

---

## Tecnologías

| Capa | Stack |
|---|---|
| **Backend** | Node.js ≥ 18.18 (ES Modules), Express 4, MongoDB + Mongoose 8, JWT (jsonwebtoken), bcryptjs, express-validator, cors, dotenv |
| **Frontend** | React 18 (Vite 5), React Router DOM 6, Context API, Axios, lucide-react (íconos) |
| **Pruebas** | `node:test` (incluido en Node, sin dependencias extra) contra una base MongoDB aislada |

## Funcionalidades y roles

Hay solo dos roles: `user` y `admin`. **Organizador** no es un rol: es cualquier usuario registrado respecto de las actividades que publicó (`createdBy`).

| Quién | Puede |
|---|---|
| Visitante | Ver inicio, catálogo con búsqueda/filtro y detalle (incluido quién organiza). Si toca "Reservar" o el corazón de favoritos se lo invita a iniciar sesión. Registrarse e ingresar. |
| Usuario | Todo lo anterior + reservar actividades ajenas (con control de cupos), ver y cancelar sus reservas, guardar/quitar favoritos, editar nombre, email y contraseña, y **publicar actividades**. |
| Organizador (usuario dueño de la actividad) | Editar y eliminar **solo sus** actividades y consultar sus participantes. No puede reservar su propia actividad. |
| Admin | Todo lo anterior + editar/eliminar **cualquier** actividad y ver sus participantes, ver/cancelar/eliminar cualquier reserva, listar/editar (nombre, email, rol)/eliminar usuarios. |

Los permisos se comprueban en el backend en cada endpoint (ocultar botones en el frontend es solo comodidad).

Reglas de negocio principales:
- No se puede reservar más que los cupos libres, ni tener dos reservas **activas** para la misma actividad, ni reservar una actividad que ya ocurrió.
- **Cancelar** una reserva cambia su estado a `cancelled` (se conserva en el historial y libera cupos). **Eliminar** borra el registro.
- Un usuario no puede cambiar su propio rol. Las contraseñas siempre se guardan hasheadas (bcrypt) y nunca se devuelven.
- La app nunca queda sin administradores: no se puede quitar el rol ni eliminar al último admin, y un admin no puede eliminarse a sí mismo desde el panel.
- **Nadie puede reservar una actividad que organiza** (`403`).
- **Capacidad:** nunca puede quedar por debajo de los lugares ocupados por reservas activas (`400`).
- **Fecha y horario:** si la actividad tiene al menos una reserva activa no se pueden cambiar (tampoco desde el panel admin); el formulario los muestra bloqueados con la explicación. Sin reservas activas se pueden cambiar, siempre a una fecha futura. Una actividad nueva también debe ser futura. Una actividad pasada se puede editar sin tocar su fecha.
- Las publicaciones aparecen directamente en el catálogo: no hay aprobación previa ni estados de publicación.
- Al **eliminar un usuario** se borran sus reservas (liberan cupos), sus favoritos se van con su documento y las actividades que organizaba pasan al admin que lo eliminó, conservando las reservas de otros participantes. Si ese admin tenía reservas activas en esas actividades, se cancelan (nadie reserva lo que organiza). Así ningún `createdBy` ni reserva apunta a un usuario inexistente.
- Al **eliminar una actividad** (organizador o admin) se borran sus reservas y se quita de los favoritos de todos los usuarios. Si tiene reservas activas, el diálogo de confirmación indica cuántos lugares reservados se pierden. No se envían notificaciones.

### Fechas y zona horaria

- Todas las actividades usan la zona **America/Argentina/Buenos_Aires** (UTC−3), indicada junto al selector.
- En la base se guarda el **instante en UTC** (`Date`). El frontend convierte UTC ↔ hora de Buenos Aires con `Intl` y una zona explícita (`frontend/src/utils/timezone.js`), sin depender de la zona horaria del navegador ni del servidor.
- Al editar, si la fecha no se modifica se reenvía el instante original exacto, así guardar no desplaza la fecha.
- El selector es un calendario propio en español (`DateTimePicker.jsx`, sin librerías): navegación por meses, día elegido resaltado, días pasados deshabilitados, hora y minutos (pasos de 5) y manejo con teclado (flechas, Inicio/Fin, Re Pág/Av Pág).

## Entidades

| Entidad | Descripción |
|---|---|
| **User** | `name`, `email` (único), `password` (hash, `select: false`), `role` (`user`/`admin`), `favorites` (referencias a `Activity`). |
| **Activity** | `title`, `description`, `category`, `date` (instante UTC), `location`, `capacity`, `price`, `imageUrl`, `createdBy` (ref. `User`). |
| **Reservation** | `user` (ref.), `activity` (ref.), `quantity`, `status` (`active`/`cancelled`). |

Los favoritos se modelan como un array de referencias dentro de `User`: es una relación simple usuario ↔ actividad, sin una entidad extra.

**`createdBy`** identifica al **organizador** de la actividad. Lo asigna siempre el backend desde `req.user` al crear; cualquier `createdBy` enviado en el body se ignora, tanto al crear como al editar (ni el organizador ni el admin pueden transferir la propiedad por request). Solo cambia cuando un admin elimina al usuario organizador (pasa a ese admin). Al devolver una actividad se expone únicamente `{ _id, name }` del organizador.

Los cupos no se guardan: `reservedCount` (lugares ocupados = suma de `quantity` de reservas activas) y `availableCapacity` se calculan en cada consulta. No hay que migrar datos: las actividades existentes ya tienen `createdBy`.

---

## Requisitos

- Node.js 18.18 o superior (probado con Node 24)
- MongoDB local en el puerto 27017, o un cluster de MongoDB Atlas

## Cómo levantarlo en local

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env        # completar JWT_SECRET con un valor propio
npm run seed                # ⚠ BORRA la base indicada en MONGO_URI y carga datos de ejemplo
npm run dev                 # API en http://localhost:5000  (npm start = sin recarga automática)

# 2. Frontend (otra terminal)
cd frontend
npm install
cp .env.example .env
npm run dev                 # App en http://localhost:5173
```

El seed crea 1 admin, 2 usuarios, 8 actividades (una, "Clase de Tango", organizada por Juan) y 1 reserva de Lucía en esa clase, con fechas **relativas al día en que se ejecuta** (siempre futuras, en hora de Argentina). Si la base local tiene datos de un seed anterior con fechas pasadas, esas actividades aparecen como "Finalizada" y no se pueden reservar: volver a correr `npm run seed`.

Por seguridad, si `MONGO_URI` no apunta a `localhost`/`127.0.0.1` el seed se cancela, salvo que se ejecute con `SEED_FORCE=true` (pensado solo para la carga inicial de una base nueva).

### Credenciales de prueba (creadas por el seed)

| Rol | Email | Contraseña |
|---|---|---|
| Admin | admin@reservapp.com | admin123 |
| Usuario (organiza "Clase de Tango") | juan@example.com | user123 |
| Usuario | lucia@example.com | user123 |

Son datos de demostración: en un entorno público conviene cambiarlas desde "Mi perfil".

### Pruebas automatizadas

```bash
cd backend && npm test     # 58 pruebas de integración de la API
cd frontend && npm test    # 4 pruebas de conversión de fechas / zona horaria
```

Backend: autenticación, permisos, validaciones, cupos, favoritos, usuarios, **organizadores** (propiedad, `createdBy` no falsificable, permisos sobre actividades ajenas, participantes, no reservar lo propio, capacidad mínima, bloqueo de fecha con reservas, limpieza al eliminar), **paginación** (orden estable, totales, búsqueda y secciones) y **fechas** (mismo instante con distintas zonas horarias del servidor). Frontend: conversión UTC ↔ Buenos Aires repetida con varias zonas horarias de "navegador".

Las pruebas del backend usan la base `mongodb://127.0.0.1:27017/reservapp_test` (o `MONGO_URI_TEST`), la vacían antes y después, y se niegan a correr si el nombre de la base no termina en `_test`. Nunca tocan la base de desarrollo.

---

## Variables de entorno

Los `.env` **no se versionan** (están en `.gitignore`). Cada carpeta tiene un `.env.example` como plantilla.

### Backend — `backend/.env`

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | No (5000) | Puerto de la API. En Render lo asigna la plataforma. |
| `MONGO_URI` | Sí | Conexión a MongoDB (local o Atlas). |
| `JWT_SECRET` | Sí | Secreto para firmar los tokens. Largo, aleatorio y distinto en cada entorno. |
| `JWT_EXPIRES_IN` | No (7d) | Duración del token. |
| `CLIENT_URL` | Sí en deploy | Origen(es) del frontend permitidos por CORS, separados por coma. Ej.: `http://localhost:5173,https://reservapp-web.onrender.com` |
| `MONGO_URI_TEST` | No | Base aislada para `npm test` (debe terminar en `_test`). |
| `SEED_FORCE` | No | `true` para permitir el seed sobre una base no local. |

### Frontend — `frontend/.env`

| Variable | Descripción |
|---|---|
| `VITE_API_URL` | URL base de la API, incluyendo `/api`. Ej.: `http://localhost:5000/api`. Se inyecta al compilar (`npm run build`). |

---

## Estructura del proyecto

```
reservas-app/
├── render.yaml                  # Blueprint de deploy (API + sitio estático)
├── backend/
│   ├── package.json             # "type": "module" (ES Modules)
│   ├── .env.example
│   ├── tests/api.test.js        # Pruebas de integración (node:test)
│   └── src/
│       ├── server.js            # Punto de entrada: carga .env, conecta y escucha
│       ├── app.js               # Express, CORS, routers y manejo de errores
│       ├── seed.js              # Datos de ejemplo (borra la base, con protección)
│       ├── config/db.js
│       ├── routes/              # Solo declaran endpoints y conectan middlewares
│       │   ├── auth.routes.js  activity.routes.js  reservation.routes.js  user.routes.js
│       ├── validations/         # Reglas de express-validator (fuera de las rutas)
│       │   ├── common.validation.js  auth.validation.js  activity.validation.js
│       │   ├── reservation.validation.js  user.validation.js
│       ├── controllers/         # Reciben req/res y delegan en servicios
│       │   ├── auth  activity  reservation  user  favorite
│       ├── services/            # Lógica de negocio y acceso a datos
│       │   ├── auth  activity  reservation  user  favorite
│       ├── middlewares/         # protect (JWT), adminOnly, validate, errorHandler
│       ├── models/              # Esquemas Mongoose: User, Activity, Reservation
│       └── utils/               # httpError, pagination, search
└── frontend/
    ├── index.html
    ├── public/favicon.svg
    ├── tests/timezone.test.js   # node:test, sin dependencias
    └── src/
        ├── App.jsx              # Rutas (públicas, privadas y admin)
        ├── context/             # AuthContext, FavoritesContext
        ├── hooks/               # useAuth, useFavorites, usePaginatedList
        ├── services/            # Única capa que hace HTTP (axios)
        │   ├── api.js  authService.js  activityService.js  reservationService.js
        │   ├── userService.js  favoriteService.js
        ├── components/          # Navbar, ProtectedRoute, AdminRoute, AdminNav, ActivityCard,
        │                        # ActivityForm (crear/editar, compartido), DateTimePicker (calendario),
        │                        # DeleteActivityDialog, CapacitySummary, ReservationCard,
        │                        # FavoriteButton, CategoryIcon (ícono por categoría), ConfirmDialog,
        │                        # Pagination, AdminSearch, ...
        ├── pages/               # Vistas (ver tabla de rutas)
        ├── utils/               # format.js (fechas/precios), timezone.js (UTC ↔ Buenos Aires),
        │                        # ownership.js (¿la actividad es mía?)
        └── styles/global.css
```

---

## Endpoints de la API

Todas las respuestas son JSON. Los errores de validación devuelven `400` con
`{ "message": "Validation error", "errors": [{ "field", "message" }] }`.

**Listados paginados.** Todos aceptan `page` (desde 1, por defecto 1) y `limit` (1–100, por defecto 20) y responden la
página pedida junto con `total`, `page` y `limit`. `total` cuenta los resultados después de aplicar permisos, búsqueda y
filtros. El orden usa `_id` como desempate para ser estable entre páginas. El frontend pide 9 elementos en las grillas de
tarjetas y 10 en tablas y listas.

### Autenticación — `/api/auth`

| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| POST | `/api/auth/register` | Registrar usuario (siempre con rol `user`). Devuelve `{ token, user }` | Público |
| POST | `/api/auth/login` | Iniciar sesión. Devuelve `{ token, user }` | Público |
| GET | `/api/auth/me` | Usuario autenticado | JWT |

### Actividades — `/api/activities`

| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| GET | `/api/activities?search=&category=&sort=&page=&limit=` | Listado con búsqueda literal, filtro y paginación (`limit` 1–100). `sort`: `date` (por defecto, fecha ascendente; panel admin) o `upcoming` (catálogo: próximas primero, la más cercana antes; después finalizadas, la más reciente antes). Incluye `availableCapacity` y `reservedCount` | Público |
| GET | `/api/activities/mine?status=&page=&limit=` | Actividades que organiza el usuario autenticado, con cupos. `status`: `upcoming` (próximas) o `finished` (finalizadas) | JWT |
| GET | `/api/activities/:id` | Detalle con cupos disponibles y organizador (`{ _id, name }`) | Público |
| GET | `/api/activities/:id/participants?page=&limit=` | Reservas de la actividad paginadas (nombre, lugares, estado, fecha) y totales de toda la actividad `{ capacity, reservedSeats, availableSeats, activeReservations, cancelledReservations }` | Organizador o admin |
| POST | `/api/activities` | Publicar (fecha futura). `createdBy` = usuario autenticado | JWT |
| PUT | `/api/activities/:id` | Editar (capacidad ≥ lugares ocupados; fecha bloqueada con reservas activas; `createdBy` se ignora) | Organizador o admin |
| DELETE | `/api/activities/:id` | Eliminar (borra sus reservas y la quita de favoritos) | Organizador o admin |

### Reservas — `/api/reservations`

| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| POST | `/api/reservations` | Crear `{ activityId, quantity }` (valida cupos, duplicados, fecha y que no sea una actividad propia) | JWT |
| GET | `/api/reservations/my-reservations?status=&page=&limit=` | Mis reservas. `status`: `active` o `cancelled` | JWT |
| GET | `/api/reservations?search=&status=&page=&limit=` | Todas las reservas. Busca por usuario, email o actividad. `summary: { total, active }` cuenta todas, sin filtros | Admin |
| GET | `/api/reservations/:id` | Ver una reserva | Dueño o admin |
| PATCH | `/api/reservations/:id/cancel` | Cancelar (cambia el estado y libera cupos) | Dueño o admin |
| DELETE | `/api/reservations/:id` | Eliminar el registro | Dueño o admin |

### Usuarios y favoritos — `/api/users`

| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| PATCH | `/api/users/me` | Editar perfil propio: `name`, `email`, y `newPassword` + `currentPassword`. No admite `role` | JWT |
| GET | `/api/users/me/favorites?page=&limit=` | Mis favoritos (actividades completas con cupos) | JWT |
| GET | `/api/users/me/favorites/ids` | Ids de todos mis favoritos, sin paginar: `{ favoriteIds }`. Marca los corazones en cualquier pantalla | JWT |
| POST | `/api/users/me/favorites/:activityId` | Agregar favorito (sin duplicados). Devuelve `{ activityId, isFavorite }` | JWT |
| DELETE | `/api/users/me/favorites/:activityId` | Quitar favorito. Devuelve `{ activityId, isFavorite }` | JWT |
| GET | `/api/users?search=&page=&limit=` | Listar usuarios. Busca por nombre o email. `summary: { total, admins }` cuenta todos | Admin |
| GET | `/api/users/:id` | Ver usuario | Admin |
| PATCH | `/api/users/:id` | Editar `name`, `email`, `role` (no contraseñas) | Admin |
| DELETE | `/api/users/:id` | Eliminar usuario (y sus reservas) | Admin |

`GET /api/health` → estado de la API.

---

## Rutas del frontend

| Ruta | Página | Acceso |
|---|---|---|
| `/` | Inicio | Público |
| `/activities` | Catálogo con búsqueda y filtro | Público |
| `/activities/:id` | Detalle, favorito y reserva | Público (reservar requiere sesión) |
| `/login`, `/register` | Ingreso y registro | Público |
| `/my-reservations` | Mis reservas (activas/canceladas) | Usuario |
| `/favorites` | Mis favoritos | Usuario |
| `/profile` | Mi perfil y cambio de contraseña | Usuario |
| `/my-activities` | Mis actividades: próximas y finalizadas, cupos, acciones | Usuario |
| `/my-activities/new`, `/my-activities/:id/edit` | Publicar / editar una actividad propia | Usuario (organizador) |
| `/my-activities/:id/participants` | Participantes de una actividad propia | Usuario (organizador) |
| `/admin/activities` (`/new`, `/:id/edit`, `/:id/participants`) | Gestión de todas las actividades | Admin |
| `/admin/reservations` | Gestión de reservas | Admin |
| `/admin/users` (`/:id/edit`) | Gestión de usuarios | Admin |

`ProtectedRoute` redirige a `/login` (y vuelve a la página original después de ingresar); `AdminRoute` además exige rol admin. La protección real está en el backend (`protect`, `adminOnly` y la verificación de propiedad en `activity.service.js`). Crear/editar usan las mismas páginas y el mismo `ActivityForm` para usuario y admin; solo cambia la ruta de regreso.

En el detalle público, el organizador ve "Ver participantes / Editar / Eliminar" en lugar del formulario de reserva.

---

## Recorrido sugerido

1. **Visitante:** `/activities` → buscar (probar con `(`) y filtrar → abrir un detalle → tocar el corazón: pide iniciar sesión.
2. **Usuario** (`juan@example.com` o uno nuevo desde `/register`): marcar favoritos en tarjetas y detalle → `/favorites` → recargar la página (persisten) → reservar con una cantidad mayor a los cupos (error) y luego una válida (los cupos bajan) → `/my-reservations` → cancelar (diálogo de confirmación; los cupos vuelven) → `/profile` → cambiar nombre/contraseña.
3. **Admin** (`admin@reservapp.com`): `/admin/activities` → crear, editar (la fecha se conserva) y eliminar → `/admin/reservations` → filtrar, cancelar y eliminar → `/admin/users` → cambiar rol, intentar quitarse el rol siendo el único admin (bloqueado), eliminar un usuario.
4. Entrar directo por URL a `/admin/users` como usuario común → redirige al inicio.
5. **Organizador y participante** (dos navegadores o una ventana de incógnito):
   1. Juan → "Mis actividades" → "Publicar actividad" → elegir un día en el calendario (los pasados están deshabilitados) y un horario → publicar. Aparece en "Próximas" y en el catálogo con la insignia "Tu actividad".
   2. En el detalle de su actividad Juan ve las acciones de gestión y no el formulario de reserva.
   3. Lucía → abrir esa actividad (muestra "Organiza: Juan Perez") → reservar 2 lugares.
   4. Juan → "Mis actividades" → "Participantes": Lucía, 2 lugares, activa; totales de ocupados y disponibles.
   5. Juan → "Editar": la fecha aparece bloqueada (hay reservas) y la capacidad no acepta menos de 2.
   6. Lucía intenta abrir `/my-activities/<id>/participants` o `/edit` de esa actividad → mensaje de acceso denegado (el backend responde 403).
   7. Juan → "Eliminar": el diálogo advierte cuántos lugares reservados se pierden.

---

## Despliegue

ReservApp está publicada en **Render** y utiliza **MongoDB Atlas** como base de datos. El despliegue se configura en [`render.yaml`](render.yaml).

1. **Base de datos:** crear un cluster M0 en Atlas, un usuario de base de datos y autorizar en Atlas los rangos de IP de salida del servicio de la API (Render → Connect → Outbound). Copiar la connection string con el nombre de base (ej. `/reservapp`).
2. **Carga inicial (una sola vez, sobre la base nueva y vacía):**
   ```bash
   cd backend
   MONGO_URI="<uri de Atlas>" SEED_FORCE=true npm run seed
   ```
   No volver a ejecutarlo en producción: borra todos los datos.
3. **Render:** *New → Blueprint* y elegir este repositorio; Render lee `render.yaml` y crea:
   - `reservapp-api` (Node, `rootDir: backend`, health check `/api/health`, `JWT_SECRET` generado automáticamente).
   - `reservapp-web` (sitio estático, `rootDir: frontend`, publica `dist` con **rewrite `/* → /index.html`** para que funcionen las rutas internas de la SPA).
4. Completar en el panel las variables marcadas como manuales:
   - API: `MONGO_URI` (Atlas) y `CLIENT_URL` = `https://reservapp-web.onrender.com`.
   - Web: `VITE_API_URL` = `https://reservapp-api-tkk0.onrender.com/api`. Después de cambiarla, volver a desplegar el sitio estático (se inyecta al compilar).
5. **Verificar:** `GET <api>/api/health`, login con el admin, y abrir directo `<web>/activities/<id>` y `<web>/admin/users` (no debe dar 404).

Si se usa otro host estático (Netlify, Vercel, etc.), hay que configurar el mismo fallback: toda ruta desconocida debe servir `index.html`. En el plan gratuito de Render la API se suspende por inactividad: la primera petición puede tardar ~1 minuto.
