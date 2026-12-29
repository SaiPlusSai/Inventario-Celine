# Design

## Context

El monolito NestJS y Electron se ejecutan localmente. La estructura actual solo implementa estado del servicio y navegación base.

## Decisions

- Mantener npm Workspaces y un único lock raíz. Desktop será un workspace privado que consume el contrato público del backend.
- Compilar desktop en `desktop/dist` y ubicar Playwright con sus pruebas en `desktop/`. El punto de entrada raíz seguirá iniciando la aplicación completa.
- Separar el controlador de estado y su módulo del ciclo de vida HTTP. No crear capas de dominio ni repositorios sin operaciones de negocio o persistencia actuales. Prisma se encapsulará en infraestructura cuando se implemente.
- Organizar React por páginas y funcionalidad de estado, con un cliente de comunicación centralizado. Mantener el contrato IPC en desktop y consumir solo sus tipos públicos desde el renderer.
- Mantener aislamiento, validación IPC y restricciones de navegación de Electron. Los módulos futuros expondrán contratos públicos y evitarán importar implementaciones internas ajenas.
- Eliminar `src/` vacío y `dist/` legado después de verificar que las compilaciones actuales usan salidas distintas. Conservar las capturas existentes hasta regenerar las pruebas.

## Risks / Trade-offs

El contrato de desktop es compartido solo como tipo y no otorga acceso privilegiado. La compilación de desktop requiere las declaraciones del backend compilado. Las pruebas integradas verifican rutas y ciclo de vida después de la migración.
