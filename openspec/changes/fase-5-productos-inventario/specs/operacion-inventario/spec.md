# Spec Delta

## Purpose

Habilitar la gestión del catálogo y la operación autorizada de inventario en Electron.

## ADDED Requirements

### Requirement: Productos y existencias operativas
La aplicación SHALL gestionar productos, marcas, categorías, variantes únicas por color y talla y referencias a fotografías locales. SHALL mostrar el stock de la sucursal autorizada.

#### Scenario: Alta y consulta
- **WHEN** un usuario autorizado guarda un producto con variantes y registra una entrada en su sucursal
- **THEN** puede consultar el producto y su cantidad por variante en esa sucursal. El saldo de la otra sucursal se conserva.

### Requirement: Movimientos y trazabilidad
La aplicación SHALL registrar entradas, salidas, traslados, intercambios, devoluciones y reversiones según las reglas aprobadas de costo, FIFO e historial.

#### Scenario: Cantidad o costo inválidos
- **WHEN** una entrada manual omite el costo, se introduce un importe con más de dos decimales o una salida supera el saldo
- **THEN** el backend rechaza la operación y conserva los saldos previos.

#### Scenario: Traslado recibido parcialmente
- **WHEN** se envían diez unidades y la sucursal de destino registra siete recibidas
- **THEN** el destino muestra siete unidades recibidas, el envío conserva tres pendientes y se puede consultar su vinculación FIFO.

#### Scenario: Correcciones y movimientos vinculados
- **WHEN** se confirma un intercambio, una devolución o una reversión autorizada
- **THEN** los cambios se reflejan de forma atómica y con referencias de trazabilidad. Los movimientos originales se conservan. Una devolución de costo desconocido genera una incidencia y espera la confirmación autorizada del costo para ingresar al saldo.

### Requirement: Acceso a inventario
El backend SHALL comprobar el permiso vigente y el ámbito del recurso de cada lectura o escritura.

#### Scenario: Acceso fuera de ámbito
- **WHEN** se solicita por su identificador un movimiento de otra sucursal sin autorización
- **THEN** el backend rechaza la consulta o modificación sin exponer los datos de la otra sucursal.
