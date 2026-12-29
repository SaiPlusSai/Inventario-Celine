# Proposal

## Why

La aplicación ya cuenta con acceso por rol y sucursal y un modelo de persistencia aprobado. La Fase 5 permite operar el catálogo de prendas y las existencias desde Electron.

## What Changes

- Registrar y editar productos, marcas, categorías, variantes por color y talla y fotografías locales.
- Consultar inventario e historial autorizados por sucursal. Registrar entradas, salidas, traslados con recepción parcial, intercambios, devoluciones y reversiones.
- Proteger las operaciones con permisos y ámbito de sucursal. Conservar la trazabilidad FIFO y el máximo de dos decimales en importes.

## Capabilities

### New Capabilities

- `operacion-inventario` — Catálogo de prendas, existencias por sucursal y movimientos operativos.

### Modified Capabilities

## Impact

Los cambios autorizables abarcan NestJS, Prisma, el contrato IPC y las vistas de Electron. Las promociones y rentabilidad corresponden a la Fase 6. Las alertas operativas corresponden a la Fase 7.
