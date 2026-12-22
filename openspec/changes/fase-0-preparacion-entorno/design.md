# Design

## Context

La aplicación operará en una laptop Windows 10 x64 de 8 GB para dos sucursales. El inventario se administra por cantidades de cada variante de producto y sucursal. La laptop deberá operar offline con PostgreSQL local y archivos locales.

## Goals / Non-Goals

**Objetivos.** Dejar operativo el entorno y preparar la revisión del descubrimiento con requisitos trazables a OpenSpec.

**Fuera de alcance.** Implementación del inventario, esquema definitivo, aplicación de escritorio, prototipos de pantalla y cambios en Supabase.

## Decisions

- El stack confirmado vincula Electron y React con un backend NestJS que expone una API REST documentada mediante OpenAPI. Prisma controla las migraciones versionadas sobre PostgreSQL estándar. El diseño de IPC y el empaquetado se detallarán en sus respectivas fases.
- OpenSpec usa el esquema `spec-driven`, skills de proyecto para Codex y los flujos Explore, Propose, Apply, Update, Sync, Verify y Archive.
- OpenSpec 2.4.2 se ejecuta con Node 22 aislado en la caché de npm, ya que el Node global 22.16.0 no cumple su requisito de versión. Para invocarlo desde la raíz del proyecto se puede usar `npx --yes --package=node@22 --package=@fission-ai/openspec@2.4.2 -- openspec <comando>`.
- Caveman funciona por sesión con `caveman codex`. Se comprobó el arranque del proxy y de Codex con `caveman codex --version`. La prueba no genera tráfico de modelo ni mide compresión. Se conservan los hooks de RTK.

## Risks / Trade-offs

- Faltan las referencias de Figma para identificar pantallas y comprobar la identidad visual aprobada. La comparación visual corresponde al descubrimiento y a cada fase de frontend.
- PostgreSQL local, el rendimiento del instalador y la operación offline no se han probado en la laptop objetivo. Se validarán sobre Windows 10 x64 con 8 GB en las fases correspondientes.

## Roadmap propuesto y especificaciones por preparar

| Fase | Alcance de la especificación |
| --- | --- |
| 1 | Descubrimiento de pantallas, flujos, requisitos funcionales y no funcionales, alcance, modelo conceptual y plan de pruebas. |
| 2 | Arquitectura Electron, React y NestJS, IPC, configuración y seguridad de la estructura base. |
| 3 | Modelo PostgreSQL, restricciones, concurrencia, integridad y migraciones Prisma. |
| 4 | Autenticación, autorización por rol y sucursal y selección de sucursal activa. |
| 5 | Productos, categorías, marcas, variantes, existencias, movimientos y fotografías. |
| 6 | Costos, precios, promociones, salidas por venta, rentabilidad y antigüedad. |
| 7 | Alertas, incidencias, notificaciones y umbrales. |
| 8 | Imágenes y textos promocionales locales y acciones para compartir. |
| 9 | Dashboard, métricas consolidadas y por sucursal, reportes y exportación. |
| 10 | Instalación local, traslado a PostgreSQL local, almacenamiento, respaldos, restauración y pruebas offline. |

## Decisiones pendientes de descubrimiento

- Variación del costo entre ingresos, precio por producto o por variante y forma de calcular la antigüedad cuando hay ingresos en varias fechas. Estas decisiones condicionan el modelo conceptual y el esquema.
- Tratamiento de las ventas y otras salidas, identificación y código de cada variante. Estas reglas condicionan la integridad del stock y su historial.
- Umbrales y reglas de alertas, datos de las fichas promocionales y formatos de exportación. Se consultarán antes de especificar los flujos afectados.
- Enlace o exportación de los mockups aprobados de Figma para identificar pantallas y componentes.
