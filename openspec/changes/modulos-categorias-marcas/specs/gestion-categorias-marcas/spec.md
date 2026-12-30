## ADDED Requirements

### Requirement: Gestión independiente de categorías y marcas

Cada catálogo MUST disponer de una pantalla con búsqueda, tabla, detalle y acciones autorizadas de creación, edición y eliminación con confirmación. MUST comunicar carga, error y vacío.

#### Scenario: Eliminar un registro sin asociaciones

- **WHEN** un usuario autorizado confirma la eliminación
- **THEN** el registro se elimina y la lista se actualiza

#### Scenario: Registro asociado

- **WHEN** una categoría o marca tiene productos asociados
- **THEN** la interfaz informa la restricción y la API impide eliminarla

#### Scenario: Acceso de consulta

- **WHEN** el usuario tiene permiso de lectura sin permiso de administración
- **THEN** puede consultar los registros
- **AND** la interfaz oculta las acciones de modificación y la API las rechaza
