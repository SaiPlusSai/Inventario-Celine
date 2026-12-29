# Design

## Context

Las fases 3 y 4 establecieron las transacciones FIFO y el acceso local. Supabase PostgreSQL es el almacenamiento de desarrollo y PostgreSQL local se utilizará en el despliegue.

## Goals / Non-Goals

Usar los flujos de productos, inventario y movimientos identificados en el descubrimiento. La fase entrega los flujos operativos y los estados verificables de incidencias ya exigidos por dichos flujos. Las pantallas de alertas, los reportes y la rentabilidad pertenecen a sus fases.

## Decisions

- Reutilizar las transacciones existentes de inventario y ampliarlas cuando falten garantías para movimientos vinculados. Mantener los saldos por combinación de sucursal y variante, la asignación FIFO por fecha y secuencia original y el historial inmutable.
- Validar los permisos y el ámbito en NestJS sobre los recursos del movimiento. Verificar el origen al despachar y el destino al recibir sin otorgar acceso general a otra sucursal.
- Gestionar las fotografías desde Electron con rutas relativas en PostgreSQL y almacenamiento local. Comprobar entradas y errores de archivo en el proceso autorizado.
- Mantener los importes como decimales exactos hasta dos posiciones y rechazar escalas mayores en las capas de validación correspondientes.
- Usar en React formularios accesibles, tablas con búsqueda y filtros según corresponda y operaciones IPC explícitas. Revisar las vistas de Figma en modo lectura al implementar.

## Risks / Trade-offs

- El retiro concurrente, la recepción repetida o parcial y un intercambio interrumpido requieren pruebas transaccionales. Las correcciones vinculadas deben coordinar las escrituras sin alterar el registro original.
- Los archivos de imagen están en el equipo que los agregó durante el desarrollo. Las referencias compartidas en Supabase pueden carecer de imagen en otro equipo. La interfaz debe manejar ese estado.

## Aprobación

El usuario aprobó el plan y autorizó implementar la Fase 5 sobre Supabase. La Fase 6 requiere aprobación expresa.
