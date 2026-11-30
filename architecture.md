# Arquitectura de CampusFix

## Visión general

CampusFix está organizado como un monorepo con una aplicación web, una API REST y una base de datos PostgreSQL.

```text
Navegador
    │
    ▼
Frontend Nuxt 4
    │ solicitudes HTTP
    ▼
API Express 5
    │ consultas y transacciones
    ▼
PostgreSQL
```

En local, Docker Compose ejecuta los tres componentes. En producción, el frontend se publica en Netlify y la API con PostgreSQL se despliega en Render.

## Componentes

| Componente | Ubicación | Responsabilidad |
| --- | --- | --- |
| Frontend | `apps/web` | Presenta el formulario, listado, filtros, historial y controles según el rol. |
| API | `apps/api` | Valida solicitudes, aplica reglas de negocio y expone la API REST. |
| Base de datos | `apps/api/db` | Define el esquema, relaciones, restricciones y datos de demostración. |
| Docker | `compose.yaml` y `docker/api.Dockerfile` | Construye y coordina los servicios locales. |

## Flujo de una incidencia

1. Una persona registra una incidencia desde el frontend.
2. El frontend envía una solicitud `POST /api/incidents` a la API.
3. La API guarda la incidencia y crea su primer registro de historial dentro de una transacción.
4. Un administrador puede asignar un técnico mediante `PATCH /api/incidents/:id`.
5. El técnico asignado o un administrador actualiza el estado.
6. Cada modificación crea una entrada en `incident_updates` con el usuario, los valores anteriores, los nuevos valores y la fecha.
7. La interfaz consulta el historial mediante `GET /api/incidents/:id/history`.

## Modelo de datos

| Tabla | Uso |
| --- | --- |
| `users` | Personas que reportan, administran o atienden incidencias. |
| `categories` | Clasificación de los problemas reportados. |
| `incidents` | Información principal de cada incidencia. |
| `incident_updates` | Bitácora de asignaciones y cambios de estado. |

Las relaciones preservan la integridad de los datos: una incidencia requiere una categoría y una persona que la reportó; un responsable y cada cambio del historial deben referirse a usuarios existentes.

## Roles y reglas de negocio

| Rol | Permisos |
| --- | --- |
| `student` | Registrar y consultar incidencias e historial. |
| `technician` | Cambiar el estado de incidencias asignadas a su usuario. |
| `admin` | Asignar o retirar técnicos y cambiar estados. |

La API aplica estas reglas:

- Solo un administrador puede asignar o retirar un técnico.
- Solo un técnico asignado puede actualizar el estado de su incidencia.
- No se puede cerrar una incidencia sin técnico asignado.
- Cada modificación conserva el estado y responsable anterior y nuevo en el historial.

## Ejecución local

`compose.yaml` crea los siguientes servicios:

| Servicio | Puerto del equipo | Puerto interno | Descripción |
| --- | --- | --- | --- |
| `web` | `3000` | `3000` | Frontend Nuxt en modo desarrollo. |
| `api` | `4000` | `3000` | API Express. |
| `db` | `5432` | `5432` | PostgreSQL 16. |

La API se conecta a PostgreSQL con `DATABASE_URL`. Dentro de la red de Docker, el host de la base de datos es `db`. La carpeta de datos se almacena en el volumen `campusfix_postgres_data`.

## Despliegue

### Netlify

Netlify construye el frontend desde `apps/web` mediante `npx nuxi generate` y publica la carpeta `dist`. La variable pública `NUXT_PUBLIC_API_BASE` debe apuntar a la URL pública de la API para que el frontend publicado pueda consultar los datos.

### Render

Render crea una base PostgreSQL y ejecuta la API a partir de `docker/api.Dockerfile`. La variable `DATABASE_URL` se obtiene de la base de datos administrada por Render. Render comprueba la disponibilidad del servicio con `GET /api/health`.

## Calidad y automatización

GitHub Actions ejecuta las verificaciones del frontend y de la API en los pull requests hacia `develop` y `master`. También valida la sintaxis de `compose.yaml`. Los flujos específicos de base de datos y actualizaciones de incidencias ejecutan pruebas de integración con PostgreSQL.
