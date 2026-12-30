# Diseño

## Decisiones

- El panel lateral permite filtrar por categoría y marca de forma independiente. Los controles de creación y edición abren un diálogo con foco administrado.
- El catálogo conserva búsqueda, ordenamiento, paginación, detalle y edición. El filtro de marca se ejecuta en el servidor junto con el de categoría.
- Inventario ofrece administración de motivos con el permiso existente `inventory.catalog.manage`. La lista incluye motivos inactivos para poder administrarlos. Las operaciones muestran motivos activos compatibles con su dirección.
- Se reutilizan los formularios, diálogos y tokens Seline. No se modifica el esquema de PostgreSQL ni el historial.

## Validación

Pruebas de API para filtros y consulta de motivos, recorrido Electron para administración y selección, y revisión visual en 1366 × 768 y 1280 × 720.
