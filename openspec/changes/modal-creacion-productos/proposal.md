# Modal de creación de productos

## Why

La creación de productos debe realizarse en un diálogo independiente para conservar el contexto del catálogo.

## What Changes

- Abrir el formulario existente en un modal centrado con fondo oscurecido.
- Permitir cancelar y cerrar, mantener el estado del catálogo y actualizarlo al guardar.

## Capabilities

### New Capabilities

- `creacion-productos` — Presentación modal de la creación.

## Impact

Frontend y pruebas de Electron. Sin cambios de validaciones, datos ni reglas de negocio.
