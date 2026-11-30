# Datos de demostración

El archivo `001_demo_data.sql` carga una colección de datos para demostrar CampusFix en un entorno local. Puede ejecutarse varias veces sin duplicar los registros.

## Carga local

Con Docker Compose iniciado desde la raíz del repositorio:

```powershell
Get-Content -Raw apps/api/db/seeds/001_demo_data.sql |
  docker compose exec -T db psql -v ON_ERROR_STOP=1 -U campusfix -d campusfix_dev
```

Para demostrar asignaciones, cambios de estado e historial desde la interfaz, inicia los servicios con `DEV_AUTH_ENABLED` habilitado:

```powershell
$env:DEV_AUTH_ENABLED = 'true'
docker compose up --build -d
```

## Usuarios creados

| Nombre | Correo | Rol |
| --- | --- | --- |
| Ana Administradora | ana.admin@campusfix.local | `admin` |
| Sofia Estudiante | sofia.estudiante@campusfix.local | `student` |
| Diego Tecnico | diego.tecnico@campusfix.local | `technician` |
| Lucia Tecnica | lucia.tecnica@campusfix.local | `technician` |

Las contraseñas almacenadas son valores de demostración. El proyecto actual no incluye autenticación mediante contraseña; la interfaz local usa el selector de usuario para probar los permisos.

## Datos creados

El script incorpora categorías de mantenimiento, seguridad, limpieza y tecnología. También agrega incidencias abiertas, en progreso, resueltas y cerradas, con prioridades baja, media y alta.

Las incidencias que no están abiertas incluyen un técnico asignado y registros de historial para demostrar el seguimiento de cambios.
