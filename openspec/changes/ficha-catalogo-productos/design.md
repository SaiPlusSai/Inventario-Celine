# Diseño

La tabla conserva búsqueda, filtros, orden y paginación. La ficha consulta el detalle mediante TanStack Query y reutiliza la caché existente. La edición reutiliza ProductEditor y las validaciones actuales. Al guardar se invalidan las consultas y se recupera la ficha.

Los precios se presentan por variante con dos decimales. Los registros históricos conservan su lectura compatible. No se modifican movimientos ni estructuras de datos.

Los diálogos de Base UI gestionan foco y Escape. Las filas admiten Enter y Espacio. Los tokens de catálogo mantienen la identidad Seline y las vistas estrechas permiten desplazamiento interno.
