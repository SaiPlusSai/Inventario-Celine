# Context

Electron ejecuta NestJS localmente. PostgreSQL puede residir en el equipo o estar conectado por el pooler de Supabase. La latencia de red y la cantidad de consultas son factores distintos del tiempo de ejecución en PostgreSQL.

## Decisions

- Solicitar ocho productos o doce existencias por página. Aplicar filtros y orden antes de paginar y desempatar con el identificador.
- Reutilizar datos de consulta con claves que incluyen la identidad y, en inventario, la sucursal y el panel. Después de una escritura, retirar las páginas inactivas afectadas y esperar la actualización de las activas antes de confirmar el guardado.
- Leer opciones de variantes al abrir la operación. Mantener comprobaciones de sucursal y permisos en el servidor.
- Resolver sesión, usuario y permisos con una lectura parametrizada. Actualizar la sucursal y el vencimiento de la sesión en una escritura.
- Iniciar la consulta de acceso en paralelo con la creación de la ventana y compartir la respuesta de arranque con el renderer.
- Medir HTTP en el cliente del banco de pruebas y capturar duración de consultas Prisma mediante un observador de prueba sin registrar argumentos SQL. Medir el renderer con métricas de Chromium.

## Trade-offs

La búsqueda parcial de variantes conserva el filtro sobre la etiqueta compuesta. La paginación reduce los datos serializados aunque el recuento y ciertos filtros puedan recorrer candidatos. El plan local del banco de pruebas guía la revisión de índices y el pool conserva su configuración.
