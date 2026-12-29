# Entrega de la Fase 5

## Implementación

Los productos permiten registrar y editar categorías, marcas, variantes y motivos. Electron guarda fotografías JPEG locales y el backend guarda referencias relativas. Las vistas muestran disponibilidad por sucursal, trámites de traslado pendientes y movimientos con sus saldos, fecha, operador, motivo y asignaciones FIFO.

Los movimientos se validan en NestJS según el permiso vigente y el ámbito activo. Entradas, salidas, ventas, intercambios, recepciones, devoluciones y reversiones usan las transacciones PostgreSQL. Un traslado entre las dos sucursales deduce su destino a partir del origen. Los traslados con recepción requieren acceso a ambas sucursales para revertirse. Las correcciones de traslados e intercambios requieren que los tramos recibidos sigan disponibles y el original queda intacto. Una devolución con costo desconocido permanece como incidencia hasta la confirmación autorizada.

## Base de desarrollo

En el esquema `celine` de Supabase se aplicó `202612290003_inventory_permissions`. La migración incorporó tres permisos de inventario sin cambiar las tablas de negocio. Prisma confirmó los tres registros de migración y el esquema actualizado. El SQL de reconstrucción quedó actualizado desde las migraciones.

## Evidencias

| Criterio | Evidencia |
| --- | --- |
| Catálogo y persistencia | La integración de inventario creó y editó un producto con sus variantes. Electron registró un producto, añadió una fotografía y registró una entrada. |
| Ámbito y permisos | Se verificaron la denegación de otra sucursal, la protección de escrituras para el perfil de lectura y el permiso de confirmación de costo. |
| Integridad y FIFO | Se rechazaron importes de tres decimales, entradas sin costo, salidas superiores al saldo y recepciones concurrentes superiores al envío. Se verificó una recepción de 7 de 10, los tramos originales, las reversiones vinculadas y la confirmación de costos. |
| Revisión visual | Las vistas Productos, Inventario y Movimientos se compararon con sus referencias de Figma en modo lectura. Los datos de demostración de Figma se sustituyeron por registros consultados en PostgreSQL y se conservó la identidad aprobada. |

La integración de inventario y Playwright se ejecutaron en esquemas desechables de Supabase. Las pruebas retiraron sus esquemas al concluir. Se usó PostgreSQL temporal local para verificar también las suites de acceso y persistencia anteriores.

Pasaron TypeScript, ESLint, la compilación, 27 pruebas de Vitest y React Testing Library y 4 pruebas de Playwright en la regresión local. También pasaron la integración de inventario y el flujo Electron de productos, fotografía y stock contra Supabase. El SQL actualizado se ejecutó sobre una base PostgreSQL vacía y Prisma no encontró diferencias de esquema. OpenSpec pasó la validación estricta con sus 7 tareas completas.

El cierre de esta fase queda para revisión. La Fase 6 requiere aprobación expresa.
