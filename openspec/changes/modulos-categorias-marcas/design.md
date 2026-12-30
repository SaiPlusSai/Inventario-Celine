# Diseño

- Categorías y Marcas comparten un componente de pantalla parametrizado y tienen rutas independientes.
- La lectura requiere `inventory.read` y las modificaciones `inventory.catalog.manage`.
- La API comprueba productos asociados antes de eliminar y conserva las claves foráneas restrictivas de PostgreSQL. Si una asociación aparece durante la operación, la restricción impide la eliminación.
- Productos conserva sus filtros y reutiliza la caché de catálogo, invalidada tras cambios.
- La interfaz reutiliza tabla, formularios, diálogos y tokens Seline.
