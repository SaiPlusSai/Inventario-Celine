# Why

El catálogo y las existencias cargaban colecciones completas antes de mostrar ocho o doce filas. La lectura del historial incluía datos operativos de existencias. El arranque y el cambio de sucursal encadenaban consultas sensibles a la latencia de PostgreSQL.

## What Changes

- Paginar y ordenar catálogo y existencias desde PostgreSQL.
- Consultar inventario, historial y opciones de operación según la pantalla o acción que las necesita.
- Reducir las consultas del cambio de sucursal y abrir Electron en paralelo con la comprobación de acceso.
- Establecer mediciones reproducibles de API, SQL y Electron en las revisiones de rendimiento.

## Capabilities

### New Capabilities

- `rendimiento-operativo` — Consultas acotadas, aislamiento de caché y evidencia de rendimiento para futuras fases.

### Modified Capabilities

## Impact

Afecta React, el contrato interno de inventario, NestJS y la inicialización de Electron. Usa el PostgreSQL y Prisma existentes. Se preservan las reglas funcionales aprobadas.
