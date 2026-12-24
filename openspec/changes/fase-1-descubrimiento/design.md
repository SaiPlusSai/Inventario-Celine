# Design

## Context

Seline Colección de Melvi Franco es una aplicación de inventario para dos sucursales operadas desde una laptop. El nombre oficial proviene de las respuestas del cliente. Figma CELINE DISEÑO se consultó en modo lectura como referencia.

## Goals / Non-Goals

Documentar el alcance aprobado, el modelo conceptual y las dependencias para las fases posteriores. La implementación requiere aprobación expresa de la Fase 1. Se excluyen POS, catálogo público en Internet, enlaces dinámicos externos y sincronización entre equipos.

## Decisions

### Arquitectura

Electron para Windows 10 x64, React + TypeScript + Vite en el renderer, NestJS + TypeScript con API REST y Swagger/OpenAPI, PostgreSQL local y Prisma Migrate. Supabase se limita a PostgreSQL temporal de desarrollo. Las fotografías se almacenan localmente con rutas relativas. Electron Builder produce el instalador Windows. El inventario opera offline en una laptop con 8 GB de RAM.

El renderer usa contextIsolation, nodeIntegration deshabilitado, sandbox cuando sea compatible e IPC validado. La API valida entradas, autorización y ámbito de sucursal. Las operaciones de stock requieren transacciones y protección contra cantidades negativas y concurrencia.

El frontend emplea TypeScript estricto, Tailwind CSS 4, shadcn/ui con Base UI, Lucide React, TanStack Table y Query, React Hook Form, Zod, React Router y Recharts cuando corresponda. Se separan presentación, dominio y servicios. Las pantallas deben verificarse con TypeScript, ESLint, Vitest, React Testing Library y Playwright según corresponda, capturas y comparación visual con Figma.

### Modelo conceptual

- Producto tiene ID interno, código comercial, nombre, categoría, marca, descripción, fotografías y precio de venta general y promocional.
- Variante identifica de forma única la combinación producto, color y talla y permite conservar códigos comerciales existentes. Puede personalizar el precio de venta.
- Sucursal mantiene existencias independientes por variante.
- Cada ingreso conserva fecha, cantidad y costo unitario de adquisición. Las cantidades disponibles conservan su antigüedad mediante consumo FIFO de los ingresos. Estos registros no son series ni lotes comerciales.
- Movimiento registra tipo, variante, sucursal, cantidad anterior, cantidad ingresada o retirada, cantidad resultante, fecha, usuario, motivo y observaciones opcionales. Una salida consume cantidades de los ingresos más antiguos y conserva el costo asignado. Las ventas registran el precio efectivamente aplicado, que debe ser mayor que cero. Las entregas gratuitas son salidas no comerciales sin ingresos ni rentabilidad comercial.
- Motivos configurables pertenecen a entradas o salidas. Las salidas por daño, pérdida, devolución a proveedor, regalo, traslado, intercambio y ajustes quedan diferenciadas de ventas.
- Permiso se crea antes de asignarlo a un rol. Los permisos pertenecen exclusivamente a roles. Cada usuario tiene un único rol y un rol admite múltiples usuarios. El usuario de sucursal tiene acceso a su sucursal y el administrador general a ambas.
- Alertas usan configuración de umbrales y datos de existencias, antigüedad, ofertas y movimientos. Los reportes consumen los mismos movimientos y costos FIFO.

### Reglas de negocio

Los motivos iniciales de entrada son Compra de mercadería, Devolución de cliente, Ajuste positivo y Otro. Los de salida son Venta, Traslado a otra sucursal, Regalo o entrega gratuita, Intercambio de productos, Producto dañado o defectuoso, Pérdida, Devolución a proveedor, Ajuste negativo de inventario y Otros motivos autorizados. El motivo es obligatorio y las observaciones son opcionales.

La venta es una salida de inventario con precio efectivo. La utilidad bruta realizada es el precio efectivo de venta menos el costo FIFO asignado a las unidades vendidas. El margen bruto es utilidad bruta dividida por precio efectivo de venta multiplicada por 100. Se distinguen rentabilidad realizada y potencial del stock disponible. Los movimientos ajenos a ventas no generan ingresos ni rentabilidad comercial. La rentabilidad potencial compara el valor de venta a precios vigentes con el costo de las cantidades restantes de cada ingreso FIFO. Se presenta como estimación separada de la rentabilidad realizada. La utilidad bruta no representa utilidad neta.

La antigüedad se calcula desde los ingresos de las cantidades aún disponibles. Las alertas incluyen stock bajo por variante y sucursal, agotado, antigüedad de 30, 60 y 90 días o más, ofertas próximas a vencer, productos sin costo de adquisición e incidencias en movimientos. Los umbrales, anticipaciones y activación de cada tipo son configurables.

### Catálogo y reportes

El catálogo es interno. La generación local permite fotografía, nombre, descripción, código, colores, tallas, precio de venta, promocional y sucursal. Permite PNG, texto comercial copiable, abrir WhatsApp y mecanismos disponibles de Facebook e Instagram. Se excluyen costos, rentabilidad e información interna. Compartir es manual y puede requerir Internet.

Reportes de inventario general y por sucursal, existencias por variante, entradas y salidas, historial, inventario estancado, rentabilidad, productos y categorías y resumen de costos y precios. Exportaciones Excel, PDF y CSV sujetas a permisos y ámbito.

### Referencia visual

Figma contiene Design System, Login, Dashboard, Inventario, Productos y formularios, Categorías y ofertas, Catálogo, Prendas vendidas, Movimientos, Reportes, Usuarios y sucursales, Prototipo y navegación, Rentabilidad y Catálogo público. El prototipo muestra navegación entre módulos, formularios y acceso a alertas y rentabilidad. La representación de prendas físicas y el catálogo público quedan sustituidos por el alcance aprobado.

El frontend usa el nombre oficial y los tokens #E6007E, #E52335, #291B28, #FFF5F8, #F9DCE9 y #FFFFFF. Se requieren escalas tonales, colores semánticos y contraste legible. Figma se conserva como referencia de distribución y componentes.



### Devoluciones y correcciones

Las devoluciones de cliente recuperan el costo original y la fecha de ingreso cuando el origen puede identificarse mediante FIFO. Si no puede identificarse, se registra una incidencia para revisión y confirmación por un usuario con inventory.cost.confirm. Se conservan la fecha original de ingreso y la fecha real de devolución o reversión como fechas distintas.

Las correcciones generan reversiones vinculadas al movimiento original. Se conserva motivo, fecha, responsable y referencia. Los movimientos históricos nunca se eliminan ni sobrescriben.

### Dependencias y dudas restantes

La rentabilidad realizada utiliza las ventas con precio efectivo positivo y su costo FIFO asignado. La estimación potencial utiliza las cantidades restantes por ingreso y sus costos, junto con los precios vigentes. Las alertas de costo faltante y las incidencias permiten detectar información pendiente de revisión.

Quedan para definición técnica la precisión monetaria y el desempate de ingresos simultáneos. Las fechas y costos originales se conservan cuando se identifica el ingreso. Las entregas gratuitas se registran como salidas no comerciales.


### Traslados e intercambios

El traslado vincula una salida de origen con una entrada en destino. Las cantidades trasladadas conservan su costo unitario y fecha original de ingreso por cada tramo FIFO. Se registra la fecha real de cada movimiento. La recepción registra únicamente las cantidades efectivamente recibidas. La diferencia queda pendiente de recepción y se notifica su cantidad. El envío y cada recepción conservan sus vínculos y costos y fechas originales FIFO.

El intercambio vincula la salida del producto entregado con la entrada del recibido. La entrada conserva su propia procedencia y costo según la información confirmada. El operador introduce obligatoriamente el costo durante el registro de la entrada del producto recibido. Sin costo no se confirma la entrada.

### Confirmación de costos

El permiso inventory.cost.confirm autoriza confirmar o corregir costos de adquisición cuando el original no puede identificarse. Se registra costo anterior si existe, costo confirmado, usuario, fecha y motivo. Toda entrada requiere costo antes de confirmarse. El permiso protege la confirmación o corrección autorizada cuando el costo original no es identificable.

### Motivos e incidencias

El catálogo de motivos es administrable sin cambios de código. Las salidas iniciales son Venta, Traslado a otra sucursal, Regalo o entrega gratuita, Intercambio de productos, Producto dañado o defectuoso, Pérdida, Devolución a proveedor, Ajuste negativo de inventario y Otros motivos autorizados. El motivo y responsable de ajustes quedan registrados.

Las incidencias requieren revisión y se distinguen de las alertas informativas. Se identifican devoluciones con costo desconocido, diferencias en conteos físicos, intentos de stock negativo, diferencias o recepciones pendientes en traslados, reversiones inconsistentes e información crítica incompleta. Las operaciones normales completadas no generan incidencias. Se administran condiciones y umbrales configurables. Cada incidencia conserva fecha, descripción, sucursal, producto o variante relacionada, responsable y estado de atención.

## Dependencias y decisiones pendientes

Los vínculos entre movimientos preservan trazabilidad de ingresos FIFO, costos y antigüedad. Las reversiones y devoluciones son movimientos nuevos. Los permisos y el ámbito de sucursal se validan en el backend. Las alertas y reportes utilizan datos autorizados y costos confirmados.

La precisión monetaria y el desempate FIFO de ingresos simultáneos son decisiones técnicas pendientes de diseño.



### Entradas y recepción parcial

Toda entrada manual requiere costo registrado antes de confirmarse, incluida la entrada de un intercambio. No se confirma una entrada sin costo. Cuando el traslado conserva un costo FIFO de origen, se mantiene ese costo y la fecha original de ingreso en destino.

En un traslado de 10 unidades con recepción de 7, se registran 7 recibidas y 3 pendientes. El sistema notifica las 3 pendientes. Se conserva la trazabilidad del envío y la recepción, sus cantidades y los costos y fechas de ingreso originales por tramo FIFO.

## Aprobación formal de la Fase 1

El usuario aprobó expresamente la Fase 1 y autorizó iniciar la planificación de la Fase 2. Se conservan las decisiones y especificaciones aprobadas. Antes de implementar se presentarán alcance, objetivos, tareas y criterios de aceptación de la Fase 2 para revisión.
