# Diseño

- El layout compartido contiene encabezado fijo, navegación desplazable y perfil fijo al pie.
- Productos agrega categorías y marcas a la navegación desplazable únicamente en su ruta.
- Los filtros se conservan en los parámetros de la ruta y comparten la consulta de catálogo con la página. La consulta predeterminada reutiliza la caché de TanStack Query.
- Los diálogos existentes gestionan creación y edición con los permisos vigentes. Inventario conserva la administración de motivos.
- El área de contenido utiliza todo el ancho restante.
