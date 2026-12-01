BEGIN;

INSERT INTO users (name, email, password_hash, role)
SELECT data.name, data.email, data.password_hash, data.role
FROM (
  VALUES
    ('Ana Administradora', 'ana.admin@campusfix.local', 'demo-admin', 'admin'),
    ('Sofia Estudiante', 'sofia.estudiante@campusfix.local', 'demo-student', 'student'),
    ('Diego Tecnico', 'diego.tecnico@campusfix.local', 'demo-technician', 'technician'),
    ('Lucia Tecnica', 'lucia.tecnica@campusfix.local', 'demo-technician', 'technician')
) AS data(name, email, password_hash, role)
WHERE NOT EXISTS (
  SELECT 1
  FROM users
  WHERE lower(btrim(email)) = lower(data.email)
);

INSERT INTO categories (name, description)
SELECT data.name, data.description
FROM (
  VALUES
    ('Limpieza', 'Residuos, derrames y mantenimiento de areas comunes.'),
    ('Mantenimiento', 'Daños en mobiliario, luminarias e infraestructura.'),
    ('Seguridad', 'Situaciones que requieren atención preventiva o inmediata.'),
    ('Tecnologia', 'Equipos, red, proyectores y recursos digitales.')
) AS data(name, description)
WHERE NOT EXISTS (
  SELECT 1
  FROM categories
  WHERE lower(btrim(name)) = lower(data.name)
);

INSERT INTO incidents (
  title,
  description,
  location,
  category_id,
  reported_by,
  assigned_to,
  status,
  priority,
  closed_at
)
SELECT
  data.title,
  data.description,
  data.location,
  category_row.id,
  reporter.id,
  technician.id,
  data.status,
  data.priority,
  CASE WHEN data.status = 'closed' THEN CURRENT_TIMESTAMP ELSE NULL END
FROM (
  VALUES
    ('Luminaria apagada en biblioteca', 'Una luminaria permanece apagada en el area de consulta.', 'Biblioteca', 'Mantenimiento', 'open', 'high', NULL),
    ('Derrame en pasillo norte', 'Hay un derrame de agua cerca de la escalera principal.', 'Edificio A', 'Limpieza', 'open', 'medium', NULL),
    ('Proyector sin imagen', 'El proyector enciende, pero no muestra imagen.', 'Aula B-12', 'Tecnologia', 'in_progress', 'high', 'diego.tecnico@campusfix.local'),
    ('Puerta de laboratorio desajustada', 'La puerta no cierra correctamente despues de la practica.', 'Laboratorio C-03', 'Mantenimiento', 'in_progress', 'medium', 'lucia.tecnica@campusfix.local'),
    ('Extintor requiere revision', 'El extintor esta proximo a su fecha de revision.', 'Edificio D', 'Seguridad', 'resolved', 'high', 'diego.tecnico@campusfix.local'),
    ('Contacto electrico sin corriente', 'Un contacto dejo de funcionar junto al escritorio.', 'Aula A-05', 'Tecnologia', 'resolved', 'low', 'lucia.tecnica@campusfix.local'),
    ('Fuga reparada en sanitario', 'La fuga reportada fue reparada y el area quedo seca.', 'Edificio B', 'Mantenimiento', 'closed', 'medium', 'diego.tecnico@campusfix.local'),
    ('Ventana asegurada', 'La ventana que no cerraba ya fue ajustada.', 'Aula C-08', 'Seguridad', 'closed', 'low', 'lucia.tecnica@campusfix.local')
) AS data(title, description, location, category_name, status, priority, technician_email)
JOIN categories AS category_row ON lower(category_row.name) = lower(data.category_name)
JOIN users AS reporter ON reporter.email = 'sofia.estudiante@campusfix.local'
LEFT JOIN users AS technician ON technician.email = data.technician_email
WHERE NOT EXISTS (
  SELECT 1
  FROM incidents
  WHERE title = data.title
    AND location = data.location
    AND reported_by = reporter.id
);

INSERT INTO incident_updates (
  incident_id,
  changed_by,
  previous_status,
  new_status,
  previous_assigned_to,
  new_assigned_to,
  comment
)
SELECT
  incident.id,
  reporter.id,
  NULL,
  'open',
  NULL,
  NULL,
  'Incidencia reportada'
FROM incidents AS incident
JOIN users AS reporter ON reporter.email = 'sofia.estudiante@campusfix.local'
WHERE incident.title IN (
  'Luminaria apagada en biblioteca',
  'Derrame en pasillo norte',
  'Proyector sin imagen',
  'Puerta de laboratorio desajustada',
  'Extintor requiere revision',
  'Contacto electrico sin corriente',
  'Fuga reparada en sanitario',
  'Ventana asegurada'
)
AND NOT EXISTS (
  SELECT 1
  FROM incident_updates AS update_row
  WHERE update_row.incident_id = incident.id
    AND update_row.previous_status IS NULL
);

INSERT INTO incident_updates (
  incident_id,
  changed_by,
  previous_status,
  new_status,
  previous_assigned_to,
  new_assigned_to,
  comment
)
SELECT
  incident.id,
  administrator.id,
  'open',
  incident.status,
  NULL,
  incident.assigned_to,
  CASE incident.status
    WHEN 'in_progress' THEN 'Tecnico asignado para atender la incidencia.'
    WHEN 'resolved' THEN 'La incidencia fue atendida y esta pendiente de validacion.'
    WHEN 'closed' THEN 'La incidencia fue atendida y cerrada.'
  END
FROM incidents AS incident
JOIN users AS administrator ON administrator.email = 'ana.admin@campusfix.local'
WHERE incident.title IN (
  'Proyector sin imagen',
  'Puerta de laboratorio desajustada',
  'Extintor requiere revision',
  'Contacto electrico sin corriente',
  'Fuga reparada en sanitario',
  'Ventana asegurada'
)
AND NOT EXISTS (
  SELECT 1
  FROM incident_updates AS update_row
  WHERE update_row.incident_id = incident.id
    AND update_row.previous_status = 'open'
    AND update_row.new_status = incident.status
    AND update_row.new_assigned_to IS NOT DISTINCT FROM incident.assigned_to
);

COMMIT;
