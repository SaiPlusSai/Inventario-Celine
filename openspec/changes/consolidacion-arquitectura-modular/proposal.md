# Proposal

## Why

La separación por paquetes ya funciona, pero quedan salidas antiguas y el estado del servicio mezcla arranque y presentación. Consolidar los límites actuales reduce el riesgo al incorporar módulos de negocio.

## What Changes

- Consolidar Electron como workspace y alojar sus pruebas E2E y compilación junto al paquete.
- Separar el estado HTTP y el arranque NestJS, y la interfaz base React en páginas y funcionalidad de estado.
- Retirar únicamente salidas antiguas regenerables y directorios vacíos. Conservar las especificaciones aprobadas.

## Capabilities

### New Capabilities

- `arquitectura-modular` — Límites y validación de los paquetes existentes.

### Modified Capabilities

## Impact

Cambian rutas de código, compilación y pruebas. No cambian los comportamientos de negocio ni las fases aprobadas.
