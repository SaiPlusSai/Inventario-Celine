# Proposal

## Why

La Fase 3 dejó persistidos operadores, roles, permisos y sucursales. La aplicación necesita identificar a la persona que opera y validar su acceso desde NestJS antes de exponer funciones de inventario.

## What Changes

- Incorporar inicio y cierre de sesión local sobre PostgreSQL, con acceso desde Electron sin conexión a Internet.
- Aplicar en NestJS las reglas aprobadas de un rol por usuario, permisos asignados a roles y validación del ámbito de sucursal.
- Permitir consultar y seleccionar la sucursal activa entre las autorizadas. Preparar los controles de administración de usuarios, roles y permisos dentro del alcance de acceso.
- Validar los flujos de acceso en PostgreSQL local y en Electron. Mantener el diseño visual aprobado como referencia.

## Capabilities

### New Capabilities

- `acceso-local` — Identidad, sesión, permisos por rol y ámbito de sucursal en la aplicación de escritorio.

### Modified Capabilities

## Impact

El alcance previsto comprende NestJS, Prisma, el contrato entre Electron y el renderer y las pantallas de acceso y administración correspondientes. La aceptación requiere comprobar inicio y cierre de sesión, aplicación de permisos en el backend y aislamiento entre sucursales. El inventario operativo, los reportes y el instalador se entregan en sus fases del roadmap.
