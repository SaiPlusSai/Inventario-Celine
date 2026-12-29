# Proposal

## Why

El backend base de NestJS expone el estado del servicio y aún carece de persistencia. La Fase 3 convierte el modelo conceptual aprobado en una base PostgreSQL reproducible que protege las existencias, los costos y el historial antes de implementar los flujos de usuario.

## What Changes

- Definir el modelo físico de catálogo, sucursales, existencias, ingresos FIFO, movimientos y trazabilidad. Representar las referencias aprobadas de usuarios, roles, permisos, motivos, ofertas e incidencias necesarias para el modelo.
- Incorporar Prisma y migraciones versionadas al workspace `backend/`. Validar su aplicación en una base PostgreSQL local desechable.
- Especificar restricciones, índices y límites de transacción. Verificar integridad, concurrencia y conservación de costos e historial mediante pruebas de base de datos.
- Aplicar el máximo aprobado de dos decimales para importes y el desempate FIFO aprobado por identificador secuencial del ingreso original.

## Capabilities

### New Capabilities

- `persistencia-inventario` — Modelo físico, integridad y migraciones de inventario.

### Modified Capabilities

## Impact

El trabajo previsto se concentra en `backend/`, el archivo de bloqueo y la documentación de desarrollo. La entrega se acepta con migración reproducible y pruebas de integridad y concurrencia en PostgreSQL local. Las pantallas, API de negocio, autenticación, operación de alertas, informes e instalador corresponden a fases posteriores. Cualquier escritura en Supabase requiere autorización separada.
