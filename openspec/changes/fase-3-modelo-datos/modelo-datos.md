# Modelo físico de datos

El esquema Prisma es la referencia para campos y relaciones. La migración inicial añade restricciones PostgreSQL, protección del historial y los motivos aprobados. Los identificadores del catálogo son textos opacos. Las existencias, movimientos, tramos e incidencias usan identificadores secuenciales.

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : clasifica
    BRAND o|--o{ PRODUCT : identifica
    PRODUCT ||--o{ VARIANT : tiene
    PRODUCT ||--o{ PRODUCT_PHOTO : referencia
    PRODUCT ||--o{ OFFER : promociona
    VARIANT ||--o{ STOCK : contabiliza
    BRANCH ||--o{ STOCK : conserva
    STOCK ||--o{ MOVEMENT : registra
    REASON ||--o{ MOVEMENT : explica
    OPERATOR ||--o{ MOVEMENT : registra
    MOVEMENT o|--o{ MOVEMENT : vincula
    MOVEMENT ||--o{ LAYER : ingresa
    LAYER o|--o{ LAYER : origina
    MOVEMENT ||--o{ ALLOCATION : consume
    LAYER ||--o{ ALLOCATION : asigna
    ALLOCATION o|--o{ LAYER : deriva
    ROLE ||--o{ OPERATOR : asigna
    BRANCH o|--o{ OPERATOR : asigna
    ROLE ||--o{ ROLE_PERMISSION : concede
    PERMISSION ||--o{ ROLE_PERMISSION : habilita
    STOCK ||--o{ INCIDENT : contextualiza
    INCIDENT ||--o| COST_CONFIRMATION : audita
```

| Modelo | Integridad e índices principales |
| --- | --- |
| `Category`, `Brand`, `Product`, `Variant` | La variante es única por producto, color y talla. El producto referencia su categoría y puede referenciar una marca. Se indexan categoría, marca y código comercial. |
| `ProductPhoto`, `Offer` | La foto referencia una ruta local relativa. La oferta tiene importe y período válido. Los índices parten del producto. |
| `Branch`, `Stock` | El saldo es único por variante y sucursal. La cantidad es entera y no negativa. Se indexa la sucursal para consultar existencias. |
| `Reason`, `Movement` | El movimiento guarda responsable, motivo, fecha, cantidad y saldos anterior y posterior. Cada venta conserva su precio efectivo positivo. Índices por existencia y fecha y por vínculo y tipo. |
| `Layer`, `Allocation` | Cada ingreso registra costo, fecha, cantidad y remanente. Los tramos derivados conservan el origen y la asignación de salida que los generó. El índice FIFO empieza por existencia, fecha y secuencia original. |
| `Operator`, `Role`, `Permission`, `RolePermission` | Cada operador tiene un rol y puede referenciar una sucursal. La clave compuesta de concesión evita asignaciones duplicadas. |
| `Incident`, `CostConfirmation` | Se indexa la existencia y el estado. La auditoría tiene una confirmación por incidencia, con costo confirmado, posible costo anterior, motivo, responsable y fecha. |

Cada operación de persistencia bloquea las existencias afectadas antes de modificar saldo o tramos. El bloqueo de varias existencias sigue el orden de sus identificadores. Un traslado calcula el pendiente desde las cantidades enviadas y recibidas. La incidencia de devolución se registra por separado de la entrada confirmada.

Todos los campos monetarios usan `Decimal` con `@db.Decimal` y PostgreSQL `numeric` sin escala fija. La regla `valid_money` exige importes finitos, no negativos y con escala máxima de dos. El flujo de escritura valida la escala en el texto de entrada antes de crear el decimal. Los porcentajes de rentabilidad y su presentación pertenecen a la fase de precios y rentabilidad.
