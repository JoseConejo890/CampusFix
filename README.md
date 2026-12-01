# CampusFix

CampusFix es una aplicación para registrar, consultar y dar seguimiento a incidencias dentro de un campus universitario.

Permite crear reportes, filtrar el listado por estado y prioridad, asignar técnicos, actualizar el estado de una incidencia y consultar el historial de cambios.

## Tecnologías

- Frontend: Nuxt 4, Vue 3, TypeScript, Tailwind CSS y Pinia.
- API: Node.js y Express 5.
- Base de datos: PostgreSQL 16.
- Entorno local: Docker y Docker Compose.
- Despliegue: Netlify para el frontend y Render para la API y PostgreSQL.

## Requisitos

- Docker Desktop en ejecución.
- Git.

No es necesario instalar Node.js para ejecutar el proyecto con Docker.

## Ejecutar el proyecto localmente

Desde la raíz del repositorio:

```powershell
docker compose up --build -d
```

Cuando los servicios estén disponibles, abre:

| Servicio | Dirección |
| --- | --- |
| Frontend | http://localhost:3000 |
| API | http://localhost:4000/api |
| Estado de la API | http://localhost:4000/api/health |

Para ver el estado de los contenedores:

```powershell
docker compose ps
```

Para detenerlos y conservar los datos locales:

```powershell
docker compose down
```

## Datos para demostración

Con la base de datos iniciada, carga los datos de ejemplo:

```powershell
Get-Content -Raw apps/api/db/seeds/001_demo_data.sql |
  docker compose exec -T db psql -v ON_ERROR_STOP=1 -U campusfix -d campusfix_dev
```

El script puede ejecutarse más de una vez sin duplicar sus registros. Crea cuentas de demostración, categorías, incidencias con diferentes estados y prioridades, además de entradas de historial.

Para probar cambios de estado, asignaciones e historial con el selector de usuarios local, inicia la API con la identidad de desarrollo habilitada:

```powershell
$env:DEV_AUTH_ENABLED = 'true'
docker compose up --build -d
```

En el entorno local, selecciona un usuario en la barra superior de la aplicación para simular sus permisos. Las cuentas de ejemplo se detallan en [los datos de demostración](apps/api/db/seeds/README.md).

## Funcionalidades

- Registro y listado de incidencias.
- Filtros por estado y prioridad.
- Catálogo de categorías y usuarios.
- Asignación de técnicos por administradores.
- Actualización de estado por administradores o técnicos asignados.
- Historial de cambios con usuario y fecha.
- Regla que impide cerrar una incidencia sin técnico asignado.

## Endpoints principales

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/health` | Comprueba que la API está disponible. |
| `GET` | `/api/categories` | Consulta las categorías. |
| `GET` | `/api/users` | Consulta los usuarios disponibles. |
| `GET` | `/api/incidents` | Lista incidencias; acepta `status`, `priority` y `categoryId`. |
| `POST` | `/api/incidents` | Crea una incidencia. |
| `PATCH` | `/api/incidents/:id` | Asigna un técnico o cambia el estado. |
| `GET` | `/api/incidents/:id/history` | Consulta el historial de la incidencia. |

La documentación de actualización e historial está en [docs/incident-updates.md](docs/incident-updates.md). La guía del esquema de datos está en [apps/api/db/README.md](apps/api/db/README.md).

## Arquitectura

Consulta [architecture.md](architecture.md) para conocer los componentes, los flujos de datos y la configuración de despliegue.

## Estructura del repositorio

```text
CampusFix/
├── apps/
│   ├── api/                # API Express y esquema PostgreSQL
│   └── web/                # Aplicación Nuxt
├── docker/                 # Dockerfile de la API
├── docs/                   # Documentación de la API
├── compose.yaml            # Servicios locales
├── netlify.toml            # Configuración del frontend
└── render.yaml             # Configuración de la API y base de datos
```

## Flujo de trabajo

No se realizan commits directos a `master` ni a `develop`.

1. Actualizar `develop`.
2. Crear una rama `feature/...` para cada tarea.
3. Probar los cambios localmente.
4. Subir la rama y abrir un pull request hacia `develop`.
5. Esperar la revisión y el merge del revisor asignado.
