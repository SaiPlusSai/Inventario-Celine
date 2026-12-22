# Tasks

## 1. Entorno y herramientas

- [x] 1.1 Revisar el repositorio vacío, la rama `main` y el remoto. Verificar Git 2.49.0.windows.1, Node.js 22.16.0, npm 10.9.2 y Codex CLI 0.179.0-alpha.5.1.
- [x] 1.2 Verificar RTK 1.3.0, su hook de Codex y la lectura de métricas con `rtk gain`.
- [x] 1.3 Instalar Caveman 5.1.0 y su skill. Verificar los binarios de Windows y el arranque del proxy y de Codex.
- [x] 1.4 Verificar las skills globales `frontend-design`, `vercel-react-best-practices`, `vercel-composition-patterns` y `web-design-guidelines`.

## 2. Supabase de desarrollo

- [x] 2.1 Registrar el MCP `supabase` para `klzfnrklucthekinkggr` y verificar su conexión OAuth en Codex.
- [x] 2.2 Instalar y verificar las dos skills oficiales de Supabase en el proyecto.
- [x] 2.3 Consultar mediante MCP la URL, tablas públicas, extensiones y migraciones. La inspección devolvió cero tablas en `public`, cero migraciones y cinco extensiones instaladas (`plpgsql`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements` y `supabase_vault`).

## 3. OpenSpec y entrega

- [x] 3.1 Inicializar `spec-driven` para Codex, activar Verify y actualizar las skills de proyecto.
- [x] 3.2 Documentar el contexto, el estándar frontend y el roadmap con las preguntas de descubrimiento.
- [x] 3.3 Validar el cambio con OpenSpec en modo estricto. La validación pasó, los cuatro artefactos se detectaron y `openspec update --dry-run` confirmó que las skills estaban al día.

La inspección de Figma quedó pendiente de recibir el enlace o una exportación. Las pruebas de aplicación y la revisión visual corresponden a las fases con pantallas implementadas.
