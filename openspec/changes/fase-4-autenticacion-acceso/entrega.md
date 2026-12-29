# Entrega de la Fase 4

## Implementación

- NestJS y Prisma. Acceso local por usuario y contraseña, alta inicial de un administrador, sesiones opacas revocables y administración de cuentas, roles y permisos. Las credenciales usan scrypt de Node con sal individual. PostgreSQL guarda el resumen del identificador de sesión y su caducidad.
- Electron y React. El proceso principal conserva el identificador de sesión en memoria. El renderer usa un conjunto explícito de operaciones IPC con validación de origen y argumentos. El acceso de loopback requiere una clave de transporte generada por cada proceso principal. Las pantallas incluyen inicio de sesión, selección de sucursal y administración de acceso.
- Autorización. NestJS consulta el rol y sus permisos vigentes y valida el recurso solicitado y la sucursal activa. Una cuenta de sucursal entra en su sede asignada. El administrador general comienza sin sucursal activa y puede elegir entre ambas. La cuenta inicial y sus permisos de gestión quedan protegidos frente a cambios desde el panel.

## Evidencia

| Criterio | Prueba |
| --- | --- |
| Alta inicial y persistencia | La migración `202612280002_local_access` se aplicó sobre una base PostgreSQL 17.12 con el esquema de la Fase 3 y también sobre bases vacías. Prisma no detectó diferencias entre el esquema migrado y el modelo. |
| Sesión local | La integración API verifica alta única, credenciales inválidas, cierre, caducidad y límite de intentos. Playwright verifica alta e ingreso con el renderer en modo offline. |
| Roles y ámbito | Las pruebas verifican permiso inexistente, concesión y revocación sobre una sesión abierta, denegación fuera de sucursal por selección y por petición directa, y revocación al desactivar una cuenta. |
| Interfaz | React Testing Library verifica campos obligatorios, foco y errores de credenciales. Playwright verifica navegación por teclado, creación y búsqueda de usuario, cambio de sucursal y acceso posterior con una cuenta limitada a su sucursal. |
| Revisión visual | Se compararon las capturas `login.png` y `usuarios.png` con las páginas Login y Usuarios y sucursales de Figma en modo lectura. Se conserva la composición de referencia con la identidad de Seline, la paleta aprobada y la fotografía del login incluida localmente. |

La sesión vence tras 30 minutos de inactividad. El servicio local admite hasta cinco intentos de acceso por minuto y ejecuta una verificación de contraseña a la vez. Las pruebas se realizaron en Windows con PostgreSQL temporal en loopback. El modo offline de Playwright se aplicó al renderer de Electron. Los endpoints de inventario se incorporarán en su fase.

Resultados verificados con `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` y `openspec validate fase-4-autenticacion-acceso --strict`. Pasaron 26 pruebas de Vitest y React Testing Library, incluidas las suites contra PostgreSQL, y 3 pruebas de Playwright con Electron. La compilación de los tres workspaces pasó.

## Revisión de cierre

El usuario aprobó formalmente el cierre de la Fase 4 y autorizó preparar la propuesta de la Fase 5. Implementar las funcionalidades de la Fase 5 requiere su aprobación expresa.

## Esquema de desarrollo en Supabase

Se aplicó el SQL de las fases 3 y 4 mediante el MCP en el proyecto existente `klzfnrklucthekinkggr`. Supabase registró la migración `20261229004726_celine_fases_3_y_4`. El esquema `celine` contiene 19 tablas, 51 índices, 4 disparadores, 15 motivos y 4 permisos. Se verificó que `anon` y `authenticated` carecen de acceso al esquema y que la regla monetaria acepta `10.25` y rechaza `10.125` y `10.250`.

Prisma se conecta por el Session pooler de Supabase con SSL y usa el esquema `celine`. La comparación del esquema remoto con el modelo Prisma no encontró diferencias. `prisma migrate resolve --applied` registró `202612280001_initial` y `202612280002_local_access` sin reaplicar su SQL. `prisma migrate status` confirmó que las migraciones están al día.

En un esquema desechable del mismo PostgreSQL de Supabase se creó una cuenta con dos sucursales desde Electron. Tras cerrar el proceso y abrirlo de nuevo, se inició sesión con la misma cuenta, se recuperaron ambas sucursales y se seleccionó una de ellas. Se retiró el esquema de prueba y el esquema `celine` quedó listo para configurar la primera cuenta real.
