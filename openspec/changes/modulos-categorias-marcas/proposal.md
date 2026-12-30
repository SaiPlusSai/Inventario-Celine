# Módulos independientes de Categorías y Marcas

## Why

Cada catálogo requiere una pantalla propia accesible desde la navegación principal.

## What Changes

- Incorporar rutas independientes con consulta, búsqueda, creación, detalle, edición y eliminación protegida.
- Retirar la navegación contextual y mantener solo los filtros en Productos.
- Conservar permisos existentes y relaciones de productos.

## Capabilities

### New Capabilities

- `gestion-categorias-marcas` — Gestión de ambos catálogos.

### Modified Capabilities

- `sistema-diseno-seline` — Navegación principal para módulos independientes.

## Impact

React, rutas, API de inventario y pruebas. Prisma utiliza las relaciones restrictivas existentes. No hay migraciones ni cambios de permisos.
