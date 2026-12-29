# Design

## Context

El backend modular se ejecuta en una laptop Windows 10 x64 con 8 GB de RAM. La Fase 1 aprobó una base local para ambas sucursales y definió las reglas de cantidades, FIFO, costos y trazabilidad. La Fase 2 cerró con la estructura ejecutable de Electron, React y NestJS.

## Goals / Non-Goals

Preparar un esquema PostgreSQL, migraciones versionadas y evidencia de integridad sobre una base local. Los flujos de usuario, controladores de negocio, autenticación y automatismos se entregan según el roadmap.

## Decisions

- Crear claves y relaciones para catálogo, variante, sucursal y existencias. Usar una combinación única por producto, color y talla y otra por variante y sucursal. Mantener el saldo y sus movimientos en la misma transacción. Guardar las rutas relativas de fotografías como referencias.
- Representar los ingresos y las asignaciones por tramo FIFO con cantidades enteras, costo y procedencia. Conservar por separado la fecha original del ingreso y la fecha real de cada movimiento posterior. Vincular envíos y recepciones, entradas y salidas de intercambios, devoluciones y reversiones a sus referencias de origen.
- Usar restricciones, claves foráneas e índices según las consultas de stock e historial. Proteger las invariantes que abarcan varias filas mediante transacciones y bloqueo de las filas relevantes en orden consistente. Las pruebas cubrirán competencia por el mismo saldo, recepciones acumuladas y reversión de escrituras si alguna falla.
- Los importes admiten como máximo dos decimales. PostgreSQL usa `numeric` sin escala fija con restricciones que rechazan escalas mayores de dos y valores no finitos. Así se valida el valor antes de cualquier coerción. Los importes de entrada se validan como texto decimal antes de convertirlos a `Decimal` de Prisma.
- El orden FIFO aprobado usa la fecha original de ingreso y el identificador secuencial estable del ingreso original como desempate. Cada tramo derivado conserva esa referencia para mantener el orden al trasladar o restituir existencias.
- Una entrada confirmada requiere costo. Si una devolución carece de costo identificable, registrar la incidencia separada del stock confirmado y permitir su confirmación posterior solo con el costo autorizado y su evidencia de auditoría. La aplicación del permiso corresponde a la capa de autorización de la fase prevista.
- Mantener Prisma en infraestructura del backend, con configuración de conexión por entorno, secretos fuera de Git, un cliente por proceso y un pool acotado. Usar PostgreSQL local para validar migraciones y operación sin dependencia de red externa.

## Risks / Trade-offs

- El saldo y sus tramos FIFO deben mantenerse coherentes. Verificar casos concurrentes con conexiones independientes y comparar saldo y movimientos tras cada transacción.
- Revisar el SQL versionado para restricciones que el esquema Prisma no exprese. Ejecutar las migraciones y comprobarlas contra una base desechable, sin afectar datos reales.
- El instalador, respaldo y restauración de la laptop corresponden a la fase de despliegue.

## Aprobación formal

El usuario aprobó el diseño y autorizó implementar la Fase 3 con un máximo obligatorio de dos decimales para todos los importes y rechazo de valores con mayor escala, sin redondeo silencioso. Confirmó expresamente el desempate FIFO por identificador secuencial del ingreso original. Pasar a la Fase 4 requiere autorización expresa.
