# Design

## Context

La Fase 3 dejó las relaciones de operadores, roles, permisos y sucursales. NestJS expone el estado en loopback y Electron ofrece una interfaz IPC limitada al renderer. El sistema opera localmente para dos sucursales desde una laptop Windows 10 x64 con 8 GB de RAM.

## Goals / Non-Goals

Habilitar identidad local, sesión y autorización para las interfaces de esta fase y establecer el mecanismo que reutilizarán los futuros módulos. La operación comercial y el acceso remoto quedan fuera del alcance.

## Decisions

- Reutilizar `Operator`, `Role`, `RolePermission`, `Permission` y `Branch`. Agregar la persistencia de credenciales y sesiones mediante una migración versionada. Las contraseñas se protegen con scrypt de Node y sal individual. La respuesta privada al proceso principal entrega el identificador de sesión en un encabezado dedicado. El renderer y los registros quedan fuera de ese intercambio. [Guía de almacenamiento de contraseñas de OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- Proponer sesiones opacas revocables que NestJS valide en cada petición protegida. Electron mantendrá el identificador en memoria del proceso principal. El renderer utilizará operaciones explícitas de preload con validación de origen y argumentos. Conservar las restricciones de navegación, aislamiento y sandbox existentes. Limitar intentos de inicio de sesión y usar PostgreSQL local con el pool acotado existente.
- Resolver permisos a través del rol vigente y comprobar además el ámbito de la sucursal sobre el recurso real. La interfaz puede ocultar acciones, y NestJS rechaza igualmente peticiones sin permiso o que incluyan una sucursal ajena. `inventory.cost.confirm` se mantiene como permiso asignable por rol.
- Proponer que el usuario de sucursal entre con su sucursal asignada. Para el administrador general, mostrar ambas opciones y requerir una sucursal activa para acciones que operen sobre una sucursal. La consulta consolidada seguirá reservada al administrador general cuando se entreguen los reportes correspondientes.
- Proponer una inicialización local del primer administrador con credenciales definidas durante la configuración. Las cuentas, roles y permisos se administrarán con acceso autorizado. No se incluirán claves predeterminadas ni datos reales en los fixtures.

## Risks / Trade-offs

- Validar que el primer administrador pueda configurarse en una base vacía y que el mecanismo de alta inicial se cierre una vez configurado.
- Verificar que la revocación y los cambios de rol se reflejen en la siguiente petición, también cuando la interfaz conserve datos de una vista anterior. Revisar el login, el selector y la administración en Electron con teclado, capturas e identidad aprobada.
- El sistema pide nuevo acceso al reiniciar Electron y mantiene la sucursal seleccionada por sesión. La sesión vence tras 30 minutos sin actividad autenticada. El inicio de sesión limita los intentos a cinco por minuto en el servicio local y al mismo tiempo ejecuta una sola verificación de contraseña para acotar memoria.

## Aprobación formal

El usuario aprobó formalmente el plan y autorizó implementar autenticación local, permisos por rol y selección de sucursal. La Fase 5 requiere autorización expresa.
