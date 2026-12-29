# Spec Delta

## Purpose

Controlar quién utiliza la aplicación local, qué operaciones puede ejecutar y a qué sucursales puede acceder.

## ADDED Requirements

### Requirement: Sesión local
La aplicación SHALL autenticar cuentas locales sin conexión a Internet. NestJS SHALL exigir sesión válida para operaciones protegidas y aceptar su revocación al cerrar sesión.

#### Scenario: Inicio sin Internet
- **WHEN** se inicia Electron sin Internet y una cuenta habilitada presenta credenciales válidas con PostgreSQL local disponible
- **THEN** se establece una sesión y se muestran las sucursales autorizadas.

#### Scenario: Credenciales inválidas o sesión cerrada
- **WHEN** se presentan credenciales inválidas o se invoca una operación protegida después de cerrar sesión
- **THEN** el backend deniega el acceso sin devolver información de credenciales ni datos protegidos.

### Requirement: Permisos por rol
Cada usuario SHALL tener un único rol. Un permiso SHALL existir antes de asignarlo y SHALL concederse exclusivamente a roles. NestJS SHALL comprobar el permiso vigente en cada operación protegida.

#### Scenario: Asignación y revocación de un permiso
- **WHEN** un administrador autorizado concede a un rol un permiso existente y posteriormente lo retira
- **THEN** los usuarios de ese rol pueden ejecutar la operación mientras el permiso está vigente y la siguiente petición se deniega después de la revocación, incluso con una sesión abierta.

#### Scenario: Administración sin permiso
- **WHEN** un usuario sin el permiso correspondiente intenta gestionar usuarios, roles o permisos
- **THEN** el backend deniega la operación y no guarda cambios.

### Requirement: Sucursal activa y ámbito
El sistema SHALL permitir seleccionar únicamente sucursales autorizadas. El usuario de sucursal SHALL tener acceso limitado a su sucursal y el administrador general SHALL poder acceder a ambas sujeto a los permisos de la operación. NestJS SHALL validar el ámbito del recurso en cada petición protegida.

#### Scenario: Solicitud fuera de ámbito
- **WHEN** un usuario de sucursal solicita otra sucursal por selección o mediante una petición directa que modifica el identificador
- **THEN** NestJS deniega la petición y conserva el contexto activo.

#### Scenario: Cambio de sucursal del administrador general
- **WHEN** el administrador general selecciona otra sucursal autorizada
- **THEN** la aplicación actualiza el contexto de trabajo y las siguientes operaciones de ámbito individual se evalúan sobre la sucursal seleccionada con el permiso correspondiente.
