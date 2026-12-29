# Tasks

## 1. Modelo y configuración

- [x] 1.1 Traducir el modelo conceptual aprobado a un diagrama entidad-relación y un diccionario con claves, cardinalidades, restricciones e índices. Registrar las decisiones aprobadas de precisión y desempate FIFO.
- [x] 1.2 Configurar Prisma en infraestructura de `backend/`, conexión PostgreSQL local por entorno, cliente y documentación de comandos reproducibles.
- [x] 1.3 Crear y revisar las migraciones versionadas. Validar el esquema en una base vacía y comprobar una segunda ejecución sin cambios.

## 2. Integridad y trazabilidad

- [x] 2.1 Definir y verificar las restricciones de variantes, sucursales, cantidades, costos y referencias. Probar entradas sin costo, claves duplicadas y rechazo de importes con más de dos decimales tanto en el backend como en PostgreSQL.
- [x] 2.2 Verificar límites de transacción y concurrencia sobre saldos y tramos FIFO usando conexiones independientes y comprobando el historial final.
- [x] 2.3 Probar recepciones parciales y su saldo pendiente, intercambio atómico, devoluciones, reversiones y auditoría de confirmación de costos en PostgreSQL local.

## 3. Evidencia y cierre

- [x] 3.1 Ejecutar comprobación de tipos, lint, compilaciones, pruebas de integración y regresión de arranque, y validación estricta de OpenSpec.
- [x] 3.2 Registrar comandos, resultados, trazabilidad y pendientes en el informe de entrega. Presentar el cierre para aprobación expresa antes de avanzar de fase.
