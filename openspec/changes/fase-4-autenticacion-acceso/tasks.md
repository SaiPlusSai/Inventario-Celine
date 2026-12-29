# Tasks

## 1. Persistencia y acceso local

- [x] 1.1 Definir las políticas de sesión y el alta inicial aprobada. Crear y validar la migración interna para credenciales y sesiones sobre PostgreSQL local con un esquema de la Fase 3.
- [x] 1.2 Implementar alta inicial, autenticación, consulta de sesión, cierre y revocación. Verificar errores de acceso y que las credenciales no aparezcan en respuestas ni registros.

## 2. Permisos y sucursales

- [x] 2.1 Implementar controles de NestJS para rol único, permisos vigentes y ámbito de sucursal. Probar permiso ausente, revocación con sesión abierta y acceso por identificador ajeno.
- [x] 2.2 Implementar administración autorizada de usuarios, roles y permisos y la selección de sucursal activa. Verificar acceso con un usuario de sucursal y un administrador general.

## 3. Electron y verificación

- [x] 3.1 Integrar las operaciones IPC explícitas y las pantallas de login, selección de sucursal y administración. Verificar navegación por teclado, estados de carga y error y capturas en Electron con referencia al diseño aprobado.
- [x] 3.2 Ejecutar TypeScript, ESLint, compilación, pruebas de integración PostgreSQL y pruebas de Electron sin Internet. Verificar la regresión de arranque y del modelo de la Fase 3.
- [x] 3.3 Ejecutar validación estricta de OpenSpec, registrar evidencias y resultados y presentar el cierre de la Fase 4 para aprobación expresa.
