# Context

La auditoría de rutas identificó Panel de trabajo, Productos, Inventario, Movimientos, Administración de acceso y Acerca del sistema. El acceso presenta inicio de sesión, configuración, carga y error. Productos tiene edición, variantes, fotografías, detalles y administración de categorías, marcas y motivos. Inventario tiene formularios de movimientos, traslados y devoluciones pendientes. Movimientos incluye historial, detalle y reversión. Acceso tiene usuarios, roles y permisos.

La interfaz anterior repetía controles, tablas y superficies entre funcionalidades y dejaba formularios de trabajo debajo de listas. El adjunto de esta sesión contiene instrucciones en texto. La captura de Vendy mencionada no está incluida.

## Goals / Non-Goals

Diseñar una aplicación administrativa que se reconozca como parte de una boutique. Mantener los datos reales y las acciones existentes. Quedan fuera los cambios de lógica, base de datos y fases funcionales.

## Decisions

- Ubicar Estado del sistema en la ruta `/configuracion`, accesible desde el sidebar. La distribución por secciones permite incorporar opciones futuras cuando se definan.

- Usar un panel editorial de bienvenida con fotografía local y navegación útil. En las vistas densas, la cabecera describe la tarea, seguida por filtros, datos y acciones. Las imágenes de catálogo provienen de las fotos locales de cada producto.
- Usar Georgia para marca y encabezados, Segoe UI para datos, formularios y navegación, y cifras tabulares en tablas. Escala de espacio de 4, 8, 12, 16, 20, 24, 32 y 40 px. Tablas y formularios usan superficies blancas y divisores suaves sobre rosa claro.
- Mantener los seis colores oficiales y usar variantes semánticas con contraste para botones, estados y foco. Tokens en el tema del frontend y piezas visuales sin lógica de negocio.
- Presentar el detalle de producto y movimientos en un diálogo Base UI. Dar prioridad a los formularios de edición sobre los listados cuando se abren. Mantener los nombres de acciones y el flujo de confirmación.
- Verificar Electron en Windows a 1366 × 768 y 1280 × 720 con datos de prueba en un PostgreSQL local aislado.

## Risks / Trade-offs

Georgia y Segoe UI aprovechan el sistema Windows y evitan descargas. Las tablas anchas conservan desplazamiento dentro de su panel para mantener legibles las columnas. La comparación con Vendy se limita a la dirección escrita disponible.
