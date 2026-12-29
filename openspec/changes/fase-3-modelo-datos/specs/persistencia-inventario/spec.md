# Spec Delta

## Purpose

Persistir las existencias y su historial con integridad verificable en PostgreSQL local.

## ADDED Requirements

### Requirement: Precisión monetaria
Todos los importes monetarios SHALL admitir un máximo de dos decimales. La validación SHALL rechazar escalas superiores a dos sin redondear ni truncar los valores.

#### Scenario: Validación en aplicación y base de datos
- **WHEN** se intenta registrar un costo o precio con tres decimales, incluso si el tercero es cero
- **THEN** se rechaza la operación antes de persistir el importe. Un importe como `10.25` se conserva exactamente.

### Requirement: Migración local reproducible
El backend SHALL disponer de migraciones Prisma versionadas, aplicables sobre PostgreSQL local con configuración por entorno y sin dependencias de servicios externos en ejecución.

#### Scenario: Base vacía y segunda ejecución
- **WHEN** se aplica el historial de migraciones a una base PostgreSQL local vacía y se ejecuta de nuevo
- **THEN** se obtiene el esquema esperado y la segunda ejecución no reaplica las migraciones ni altera datos existentes.

### Requirement: Integridad de existencias y costos
La persistencia SHALL mantener variantes únicas por producto, color y talla, saldos independientes por variante y sucursal, cantidades no negativas y un costo registrado para cada entrada confirmada. SHALL conservar por separado el costo de adquisición y el precio de venta aplicado.

#### Scenario: Salidas simultáneas sobre el mismo saldo
- **WHEN** dos transacciones intentan retirar cuatro unidades cada una de cinco disponibles en la misma sucursal
- **THEN** solo una salida se confirma, queda una unidad y el historial y las asignaciones FIFO reflejan únicamente la salida confirmada.

#### Scenario: Datos incompatibles con el modelo
- **WHEN** se intenta duplicar una variante o confirmar una entrada manual sin costo, incluida la de un intercambio
- **THEN** se rechaza la escritura y el inventario confirmado queda intacto.

### Requirement: Trazabilidad FIFO y movimientos
La persistencia SHALL registrar asignaciones FIFO con su origen, cantidades, costo y antigüedad. SHALL conservar los movimientos originales y vincular traslados, intercambios, devoluciones y reversiones con sus referencias.

#### Scenario: Recepción parcial
- **WHEN** se envían diez unidades y se registran siete recibidas
- **THEN** quedan siete registradas en destino y tres pendientes consultables, con sus vínculos, costos y fechas originales por tramo FIFO. Una recepción posterior que supere el pendiente se rechaza.

#### Scenario: Devolución o reversión trazable
- **WHEN** se registra una devolución o reversión con origen identificado
- **THEN** el nuevo movimiento conserva su fecha real y se enlaza con el origen sin sobrescribir el historial ni perder el costo y la antigüedad originales.

#### Scenario: Costo original no identificable
- **WHEN** se registra una incidencia de devolución cuyo costo original no puede recuperarse
- **THEN** la incidencia queda vinculada sin confirmar stock ni atribuir un costo estimado. El modelo permite auditar una confirmación autorizada con costo anterior si existe, costo confirmado, usuario, fecha y motivo.

#### Scenario: Escritura vinculada incompleta
- **WHEN** falla una escritura durante el registro transaccional de un intercambio
- **THEN** no quedan entradas, salidas ni cambios de saldo parciales de esa operación.
