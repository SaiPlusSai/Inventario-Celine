# Spec Delta

## Purpose

Definir el comportamiento aprobado de Seline Colección de Melvi Franco y sus criterios verificables para el inventario local.

## ADDED Requirements

### Requirement: Productos y variantes
El sistema SHALL registrar y editar productos con ID interno, código comercial y variantes identificadas de forma única por producto, color y talla. SHALL conservar códigos comerciales existentes y permitir precio general y precio personalizado por variante.

#### Scenario: Precio de variante
- **WHEN** una variante tiene precio personalizado
- **THEN** se utiliza ese precio en lugar del precio general del producto.

### Requirement: Existencias por sucursal
El sistema SHALL administrar cantidades independientes por variante y sucursal. SHALL impedir stock negativo y conservar movimientos con fecha, responsable, motivo, cantidad anterior, cantidad del cambio y resultado.

#### Scenario: Ingreso con costo
- **WHEN** se confirma un ingreso
- **THEN** se registra fecha, cantidad y costo unitario, se aumenta el stock correspondiente y se conserva el historial de costos.

#### Scenario: Retiro excesivo
- **WHEN** se solicita retirar más que el stock disponible
- **THEN** se rechaza el movimiento y se conserva el stock.

### Requirement: Motivos configurables
El sistema SHALL exigir un motivo de un catálogo configurable para cada movimiento y permitir observaciones opcionales. Las entradas iniciales son Compra de mercadería, Devolución de cliente, Ajuste positivo y Otro. Las salidas iniciales son Venta, Traslado a otra sucursal, Regalo o entrega gratuita, Intercambio de productos, Producto dañado o defectuoso, Pérdida, Devolución a proveedor, Ajuste negativo de inventario y Otros motivos autorizados.

#### Scenario: Motivo ausente
- **WHEN** se intenta confirmar un movimiento sin motivo
- **THEN** el sistema impide la confirmación.

### Requirement: FIFO y antigüedad
El sistema SHALL consumir primero las cantidades disponibles de los ingresos más antiguos y conservar el costo asignado y la fecha de las cantidades restantes.

#### Scenario: Salida de varios ingresos
- **WHEN** una salida consume cantidades de más de un ingreso
- **THEN** se asignan primero las unidades de ingresos anteriores y se conserva la antigüedad de las restantes.

### Requirement: Venta como salida
El sistema SHALL registrar ventas como salidas de inventario con precio efectivamente aplicado y distinguirlas de daño, pérdida, devolución y ajustes.

#### Scenario: Salida por daño
- **WHEN** se registra una salida por daño
- **THEN** se reduce el stock y el movimiento queda excluido de ventas y rentabilidad comercial.

### Requirement: Rentabilidad
El sistema SHALL calcular utilidad bruta como precio efectivo menos costo FIFO asignado y margen bruto como utilidad bruta dividida por precio efectivo multiplicada por 100. SHALL distinguir rentabilidad realizada y potencial y permitir consulta por producto, variante, categoría, marca, sucursal y periodo.

#### Scenario: Venta con descuento
- **WHEN** una venta registra un precio efectivo inferior al precio regular
- **THEN** el cálculo utiliza el precio efectivo y el costo FIFO de las unidades vendidas.

### Requirement: Alertas
El sistema SHALL generar alertas de stock bajo configurable por variante y sucursal, stock agotado, antigüedad con umbrales configurables inicialmente de 30, 60 y 90 días o más, ofertas próximas a vencer e incidencias en movimientos.

#### Scenario: Umbral de antigüedad
- **WHEN** las cantidades disponibles alcanzan un umbral configurado
- **THEN** se identifica la alerta de inventario estancado según la fecha del ingreso.

### Requirement: Catálogo promocional local
El sistema SHALL permitir consulta interna y generar PNG y textos comerciales con fotografía, nombre, descripción, código, colores, tallas, precios y sucursal. SHALL permitir copiar texto, descargar imagen, abrir WhatsApp y usar mecanismos disponibles para Facebook e Instagram.

#### Scenario: Preparar una pieza
- **WHEN** se genera contenido promocional
- **THEN** la pieza excluye costos de adquisición, rentabilidad y datos internos y queda disponible para compartir manualmente.

### Requirement: Reportes
El sistema SHALL ofrecer reportes de inventario general y por sucursal, existencias por variante, entradas y salidas, historial, inventario estancado, rentabilidad, productos y categorías y costos y precios. SHALL exportar a Excel, PDF y CSV según permisos.

#### Scenario: Consulta consolidada
- **WHEN** el administrador general consulta un reporte
- **THEN** puede consultar datos consolidados y por sucursal.

### Requirement: Autorización dinámica
El sistema SHALL permitir crear permisos antes de asignarlos exclusivamente a roles. Cada usuario SHALL tener un único rol. El backend SHALL validar permisos y ámbito de sucursal en cada operación.

#### Scenario: Acceso fuera de sucursal
- **WHEN** un usuario de sucursal intenta acceder a otra sucursal
- **THEN** el backend deniega la operación.

### Requirement: Identidad y operación local
El sistema SHALL usar el nombre Seline Colección de Melvi Franco, Electron, React, TypeScript, Vite, NestJS, PostgreSQL local y Prisma. El frontend SHALL centralizar la paleta fucsia #E6007E, rojo #E52335, ciruela #291B28, rosa #FFF5F8, pastel #F9DCE9 y blanco #FFFFFF con estados semánticos accesibles.

#### Scenario: Operación sin Internet
- **WHEN** la laptop está desconectada
- **THEN** el inventario y la preparación local de contenido siguen disponibles.


### Requirement: Devoluciones de cliente
El sistema SHALL recuperar el costo original de adquisición cuando pueda identificarlo mediante FIFO. Cuando no pueda identificarlo, SHALL registrar una incidencia para revisión autorizada y exigir el costo al registrar la entrada.

#### Scenario: Costo original desconocido
- **WHEN** se registra una devolución sin costo original identificable
- **THEN** se registra una incidencia para revisión autorizada y no se confirma una entrada sin costo.

### Requirement: Reversiones
El sistema SHALL corregir movimientos mediante reversiones vinculadas al original, conservando motivo, fecha, responsable y referencia. SHALL conservar intactos los movimientos históricos.

#### Scenario: Corregir movimiento
- **WHEN** se confirma una corrección autorizada
- **THEN** se registra una reversión vinculada y el movimiento original permanece consultable.

### Requirement: Precio de venta positivo
El sistema SHALL rechazar ventas con precio efectivo cero. Las entregas gratuitas SHALL registrarse como salidas no comerciales sin ingresos ni rentabilidad comercial.

#### Scenario: Venta a precio cero
- **WHEN** se intenta registrar una venta con precio efectivo cero
- **THEN** el sistema rechaza la venta.

### Requirement: Configuración de alertas
El sistema SHALL permitir configurar umbrales, anticipaciones y activación por tipo para stock bajo, stock agotado, inventario estancado, ofertas próximas a vencer, productos sin costo de adquisición e incidencias de inventario.

#### Scenario: Tipo desactivado
- **WHEN** se desactiva un tipo de alerta
- **THEN** no se generan nuevas alertas de ese tipo mientras permanezca desactivado.

### Requirement: Rentabilidad potencial
El sistema SHALL valorar el inventario disponible mediante cantidades restantes y costos unitarios de sus ingresos FIFO. SHALL comparar ese costo con los precios de venta vigentes para estimar utilidad potencial y distinguirla de la rentabilidad realizada.

#### Scenario: Estimar utilidad potencial
- **WHEN** se consulta rentabilidad potencial
- **THEN** se usa el costo de cantidades restantes de cada ingreso y se muestra la estimación por separado de ventas realizadas.


### Requirement: Fechas y costos de devoluciones y reversiones
El sistema SHALL conservar la fecha original de ingreso y la fecha real de devolución o reversión. Cuando se identifica el ingreso original mediante FIFO, SHALL recuperar su costo y antigüedad. Cada devolución o reversión SHALL ser un movimiento nuevo vinculado al original.

#### Scenario: Ingreso original identificado
- **WHEN** una devolución identifica las cantidades del ingreso original
- **THEN** se recuperan su costo y fecha de ingreso y se registra la fecha de la devolución.

### Requirement: Auditoría de costos confirmados
El sistema SHALL exigir inventory.cost.confirm para confirmar o corregir el costo cuando el original no sea identificable. SHALL registrar costo anterior si existe, costo confirmado, usuario, fecha y motivo. Una entrada manual sin costo SHALL rechazarse antes de confirmarse.

#### Scenario: Confirmación sin permiso
- **WHEN** un usuario sin inventory.cost.confirm intenta confirmar el costo
- **THEN** el backend deniega la operación.

### Requirement: Incidencias de inventario
El sistema SHALL distinguir incidencias de alertas informativas y registrar fecha, descripción, sucursal, producto o variante, responsable y estado de atención. Las condiciones y umbrales configurables SHALL poder administrarse.

#### Scenario: Operación anormal
- **WHEN** se detecta una devolución sin costo identificable, diferencia de conteo físico, intento de stock negativo, traslado con diferencias o recepción pendiente según las condiciones configuradas, reversión inconsistente o información crítica incompleta
- **THEN** se registra la incidencia para revisión.

#### Scenario: Operación normal
- **WHEN** una compra, venta o traslado se completa correctamente
- **THEN** no se genera una incidencia por esa operación.

### Requirement: Traslados entre sucursales
El sistema SHALL vincular la salida de origen y la entrada de destino de un traslado, conservando cantidades, costos y fechas originales de ingreso de cada tramo FIFO.

#### Scenario: Traslado completado
- **WHEN** se completa la recepción de las cantidades trasladadas
- **THEN** las existencias de destino conservan costo y antigüedad originales y ambos movimientos quedan vinculados.

### Requirement: Intercambios
El sistema SHALL vincular la salida del producto entregado con la entrada del producto recibido en un intercambio.

#### Scenario: Consultar intercambio
- **WHEN** se consulta uno de los movimientos del intercambio
- **THEN** se puede identificar el movimiento correspondiente del otro producto.

### Requirement: Clasificación comercial de salidas
El sistema SHALL distinguir ventas de regalos, traslados, intercambios, daños, pérdidas, devoluciones a proveedor y ajustes. Los motivos de salida SHALL ser administrables sin cambios de código. Las salidas no comerciales SHALL quedar excluidas de ingresos y rentabilidad por venta.

#### Scenario: Entrega gratuita
- **WHEN** se registra una entrega gratuita
- **THEN** disminuye el stock y el movimiento queda clasificado como no comercial.


### Requirement: Costo obligatorio de entrada
El sistema SHALL exigir un costo de adquisición al registrar manualmente una entrada, incluida la entrada de un intercambio. SHALL impedir su confirmación cuando falte el costo.

#### Scenario: Entrada sin costo
- **WHEN** se intenta confirmar una entrada manual sin costo
- **THEN** se rechaza la confirmación y se solicita el costo.

### Requirement: Recepción parcial de traslado
El sistema SHALL registrar las cantidades efectivamente recibidas en destino, conservar el saldo pendiente y notificarlo. SHALL vincular envío y recepción y preservar costo unitario y fecha original de ingreso de cada tramo FIFO.

#### Scenario: Recepción de siete de diez unidades
- **WHEN** se envían 10 unidades y destino registra la recepción de 7
- **THEN** se registran 7 recibidas, quedan 3 pendientes y se notifica ese saldo.
- **AND** las 7 recibidas conservan sus costos y antigüedad originales vinculados al envío.

