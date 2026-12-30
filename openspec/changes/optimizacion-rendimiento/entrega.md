# Auditoría de rendimiento

## Entorno y método

La prueba `desktop/tests/performance.e2e.ts` usa Electron compilado en Windows y PostgreSQL 17 local. Crea un esquema temporal, dos sucursales, 1.500 productos, 3.000 variantes, 6.000 filas de stock y una entrada de inventario. Las mediciones HTTP incluyen el tiempo de NestJS, autorización, consultas y lectura de la respuesta. Las mediciones de interfaz incluyen la interacción y la espera hasta que la tabla está visible. Chromium registra tiempo de JavaScript y layout, que engloba el trabajo del renderer y no mide commits de React por separado.

El sondeo de Supabase usó exclusivamente `SELECT 1`. Prisma tardó 1.398 ms en establecer la conexión. La primera consulta tomó 371 ms y la mediana de las nueve siguientes fue 182 ms. La diferencia frente a la conexión local evidencia la penalización de encadenar consultas en ese destino. Las cifras de Supabase corresponden al sondeo de red y no a las mejoras de API local.

## Diagnóstico y decisiones

- La tabla de productos recibía 1.500 registros completos para mostrar ocho. Inventario recibía 3.000 filas de la sucursal y datos de historial para mostrar doce. El historial pedía a su vez todas las existencias. La API ahora pagina las tablas en PostgreSQL y separa sus lecturas. Las opciones de variante se cargan al abrir un formulario y siguen representando el inventario de la sucursal en operaciones que requieren elegir variantes.
- El cambio de sucursal consultaba la sesión y sus relaciones en varios pasos, renovaba la sesión por separado y volvía a leer la lista de sucursales tras validar la seleccionada. Una lectura SQL parametrizada reúne sesión, usuario, rol y permisos. La lista autorizada se consulta una vez y una escritura persiste la sucursal y su vencimiento.
- La vista aplica caché acotada con claves por identidad, sucursal y filtros. Las mutaciones descartan páginas inactivas afectadas y esperan la actualización de las activas antes de mostrar confirmación. Las columnas de inventario se estabilizaron y se reutiliza el formateador de fecha.
- Electron crea la ventana en paralelo con el arranque de NestJS y la consulta de acceso. La primera lectura se comparte con el renderer. La foto editorial servida se convirtió de PNG a JPEG al 90 % manteniendo su resolución. Pasó de 2.350 KB a 326 KB. Se conserva el original. Las fotos del catálogo se renderizan con carga diferida y el catálogo solo solicita las de la página.
- En las lecturas de traslados, PostgreSQL agrega las recepciones y devuelve los envíos pendientes. Se usa el índice existente de movimiento original y tipo para localizar recepciones y reversiones. La lógica transaccional de FIFO y las comprobaciones de concurrencia se mantienen.

## Cómo repetir la prueba

Usar la base temporal local de pruebas configurada en `SELINE_INVENTORY_TEST_DATABASE_URL`. Con `SELINE_BENCHMARK=1`, ejecutar la prueba Playwright `performance.e2e.ts` desde el workspace de escritorio después de compilar. La prueba guarda `mediciones.json` bajo el directorio de resultados. Para ejecutar el mismo banco contra la compilación anterior al cambio, usar además `SELINE_BENCHMARK_BASELINE=1`.

## Comparación local

Base instrumentada de una ejecución y mediana de tres repeticiones de la versión final. La máquina usa Windows 10 Pro, un i5-10600K y 15 GiB de RAM disponibles según Node. El conjunto de prueba se recreó para cada ejecución.

| Medición | Base | Final |
| --- | ---: | ---: |
| Ventana de Electron disponible para la prueba | 934 ms | 962 ms |
| Inicio de sesión disponible desde el lanzamiento | 1.042 ms | 1.062 ms |
| DOMContentLoaded desde la navegación del renderer | 126 ms | 749 ms |
| Inicio del API NestJS | 228 ms | 230 ms |
| Conexión inicial PostgreSQL local | 33 ms | 33 ms |
| SELECT 1 con conexión local establecida | 2,8 ms | 2,8 ms |
| Catálogo inicial, HTTP | 92 ms | 20 ms |
| Catálogo inicial, respuesta | 578.117 B | 3.986 B |
| Inventario inicial, HTTP | 176 ms | 71 ms |
| Inventario inicial, respuesta | 787.682 B | 4.094 B |
| Historial aislado, HTTP | 176 ms con respuesta combinada | 13 ms |
| Cambio de sucursal, HTTP | 16 ms | 15 ms |
| Entrada de inventario, HTTP | 29 ms | 30 ms |
| Navegar a Productos | 251 ms | 158 ms |
| Navegar a Inventario | 236 ms | 89 ms |
| Cambio de sucursal y tabla actualizada | 331 ms | 60 ms |
| Navegar a Movimientos | 60 ms | 76 ms |
| Volver a Productos | 66 ms | 63 ms |
| JavaScript del renderer durante el recorrido | 117 ms | 50 ms |
| Layout del renderer durante el recorrido | 22 ms | 21 ms |

La base usaba un mismo recurso para existencias e historial. Navegar entre dichas vistas podía reutilizar la respuesta combinada. El historial ahora requiere su propia consulta al abrirlo. Su respuesta fue de 925 B en la prueba. La disponibilidad del inicio de sesión y la operación de entrada se mantuvieron cerca de la base. El DOM tarda más desde el inicio de la navegación al solaparse con el arranque del backend. Dado que la ventana y el formulario de acceso se habilitan en tiempos similares, estas cifras no demuestran una mejora en el arranque de extremo a extremo.

### Consultas y planes

El observador de Prisma registró 5 sentencias para el cambio de sucursal, 12 para catálogo, 11 para inventario y 13 para el historial aislado. Sus duraciones sumadas en la versión final rondaron 8, 14, 22 y 5 ms respectivamente. La entrada registró 13 sentencias y unos 14 ms sumados, con 30 ms de HTTP. Una suma de consultas paralelas no equivale al tiempo de reloj del endpoint. La diferencia entre API y SQL incluye planificación de las solicitudes, espera de conexiones, resolución de relaciones, serialización y otras operaciones de la aplicación. Las mediciones no atribuyen ese tiempo exclusivamente a Prisma.

`EXPLAIN (ANALYZE, BUFFERS)` para obtener los primeros 12 identificadores de stock de la sucursal usó `Limit → Index Scan` sobre `Stock_pkey`. En la ejecución final tardó 0,022 ms, con cuatro bloques en caché y once filas descartadas por sucursal. El plan respalda conservar los índices para esta consulta. El pool sigue en cuatro conexiones porque este banco no midió saturación bajo carga concurrente. Las búsquedas parciales y volúmenes históricos mayores requieren un banco más amplio para decidir índices adicionales.

### Validación y límites

Pasaron compilación, TypeScript, 27 pruebas de Vitest, 6 pruebas Playwright en Electron y 3 repeticiones de la medición. ESLint terminó sin errores y con dos avisos existentes sobre React Compiler y TanStack Table. OpenSpec validó los 10 elementos en modo estricto.

El benchmark incluye pocas escrituras y se centra en apertura y navegación. Registra el tiempo de las sentencias Prisma y la respuesta de la escritura. La latencia de cada transacción FIFO bajo carga queda pendiente. Los tiempos del renderer son agregados. Queda pendiente comprobar memoria y tiempos de operación en el equipo objetivo con 8 GB. La mejora queda para revisión.
