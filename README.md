# Seline Colección de Melvi Franco

Aplicación de escritorio para la gestión de inventario. La base actual incluye navegación, consulta del servicio local y administración del acceso por rol y sucursal.

## Ejecutar en Windows

En el equipo nuevo, instala Node.js 22.12 o superior. Desde la raíz del repositorio, prepara la configuración local:

```powershell
Copy-Item backend/.env.example backend/.env
```

Si `backend/.env` ya existe, conserva el archivo y revisa que contenga `DATABASE_URL`. Usa la URI de PostgreSQL del mismo proyecto Supabase, con `schema=celine` y `sslmode=require`. En redes IPv4, usa la URI de **Session pooler** del panel **Connect**. Después, ejecuta:

```powershell
npm ci
npm run dev
```

La instalación prepara Prisma y Electron. `npm run dev` compila y abre Seline. `npm start` abre la última compilación. Electron inicia NestJS en el mismo proceso y comprueba el acceso a Supabase con una consulta de solo lectura antes de cargar React. Si la conexión falla, la ventana muestra el diagnóstico y permite reintentar. Para usar la base existente basta con configurar la conexión y entrar con tu usuario.

La API de NestJS escucha en `127.0.0.1`. La aplicación solicita un puerto libre de forma predeterminada. Para consultar Swagger durante el desarrollo, configura un puerto fijo en `backend/.env` según el [ejemplo de entorno](backend/.env.example) y abre `http://127.0.0.1:<puerto>/api/docs`. El documento OpenAPI se sirve en `/api/docs-json`.

React usa el puente IPC de Electron. El proceso principal toma el puerto real de NestJS y realiza las peticiones HTTP desde allí. `GET /api/health` comprueba que NestJS responde. La consulta autenticada `GET /api/access/state` verifica también que PostgreSQL responde y que el esquema configurado contiene las tablas de acceso.

En una distribución empaquetada, guarda la misma configuración en el archivo `.env` del directorio `userData` de Electron. En Windows el directorio predeterminado para este proyecto es `%APPDATA%\seline-inventario`. Las variables `DATABASE_URL` y `SELINE_API_PORT` del proceso principal tienen prioridad sobre el archivo en ambos modos. Mantén la URI fuera del directorio del frontend y del paquete distribuido.

Si falla el arranque, consulta `logs/startup.log` dentro del directorio `userData` en Windows. El registro incluye el arranque de NestJS, el puerto local y el resultado de la consulta de acceso a Supabase. Si cambias las credenciales de un backend que ya está escuchando, cierra y vuelve a abrir Seline para recargar el archivo.

## Estructura

| Ruta | Responsabilidad |
| --- | --- |
| `frontend/` | React, Vite, Tailwind, código de interfaz, configuración y pruebas de componentes. |
| `backend/` | Monolito NestJS. `src/server.ts` administra HTTP, `src/application.module.ts` compone módulos y `src/modules/` contiene sus límites. Pruebas en `tests/`. |
| `desktop/` | Workspace Electron. `src/` contiene proceso principal, preload y contrato IPC. `tests/` y la configuración de Playwright verifican la aplicación integrada. |
| `frontend/src/app.tsx`, `pages/`, `features/` | Navegación, páginas y funcionalidades con sus clientes y hooks. `components/` y `styles.css` reúnen componentes y tokens compartidos. |
| `openspec/` y `.agents/` | Especificaciones, tareas y skills del repositorio. |

npm Workspaces resuelve los tres paquetes con una instalación y un `package-lock.json` en la raíz. Las compilaciones se escriben en `frontend/dist/`, `backend/dist/` y `desktop/dist/`. El backend debe compilarse antes de compilar desktop, que consume su contrato público.

El backend separa presentación HTTP y arranque. Los módulos futuros encapsularán sus casos de uso y la persistencia cuando existan esas responsabilidades. El renderer consume tipos del contrato IPC de desktop y no accede a Node. Electron valida el origen y los argumentos de IPC.

## Trabajar por paquete

```powershell
npm run build --workspace frontend
npm run preview --workspace frontend
npm test --workspace frontend
npm run build --workspace backend
npm test --workspace backend
npm run build --workspace desktop
```

La vista previa de Vite sirve la interfaz en el navegador. Para comprobar la conexión real mediante preload e IPC, usa `npm run dev` desde la raíz.

## PostgreSQL de desarrollo y Prisma

En la URI de PostgreSQL, codifica los caracteres especiales de la contraseña según el formato URL. Conserva el usuario, el host y el puerto que muestra **Connect** para el modo elegido.

Desde la raíz, usa los comandos de Prisma para consultar el estado y aplicar las migraciones autorizadas:

```powershell
npm run db:generate --workspace backend
npm run db:validate --workspace backend
npm run db:status --workspace backend
npm run db:deploy --workspace backend
```

El archivo `backend/prisma/creacion-inventario-celine.sql` reconstruye los objetos y datos iniciales en un esquema vacío. Cuando se instale mediante SQL, registra las migraciones verificadas como aplicadas con Prisma Migrate antes de ejecutar `db:deploy` sobre ese mismo esquema.

Para pruebas de persistencia, aplica las migraciones a una base desechable separada en `127.0.0.1` con nombre terminado en `_phase3`. Configura `SELINE_TEST_DATABASE_URL` con esa conexión y ejecuta `npm run test:db --workspace backend`. Las pruebas insertan datos de prueba en esa base.

## Primer acceso

1. Configura `DATABASE_URL` para el proyecto Supabase existente y abre Electron con `npm run dev`.
2. Entra con tu usuario de Seline. Si la base ya tiene el esquema instalado pero aún carece de un administrador, la aplicación pide configurarlo y completar los nombres de las sucursales que falten.
3. Inicia sesión y selecciona la sucursal activa. En **Administración de acceso**, crea roles y asigna permisos antes de crear los usuarios de sucursal.

El acceso utiliza el PostgreSQL configurado en el backend y la contraseña inicial se define en la aplicación. La sesión vence tras 30 minutos de inactividad y finalizar Electron requiere iniciar sesión de nuevo. Para ejecutar las pruebas de acceso de NestJS y Playwright, configura `SELINE_ACCESS_TEST_DATABASE_URL` con otra base desechable en `127.0.0.1` cuyo nombre termine en `_phase4`. Las pruebas crean esquemas aislados en esa base.

## Productos e inventario

El administrador general recibe permisos de consulta, catálogo y movimientos. Desde **Administración de acceso** puede asignar `inventory.read`, `inventory.catalog.manage`, `inventory.movements.manage` e `inventory.cost.confirm` según las funciones de cada rol. Vuelve a iniciar sesión después de cambiar permisos para actualizar el menú.

En **Productos**, registra una categoría y luego un producto con sus variantes. Guarda el producto antes de adjuntar fotos. Electron guarda las fotos en `product-photos` dentro de su directorio de datos de usuario. En **Inventario**, selecciona la sucursal activa y elige la operación. **Movimientos** muestra el saldo anterior y posterior, los vínculos y los tramos FIFO.

Las pruebas de inventario se habilitan con `SELINE_INVENTORY_TEST_DATABASE_URL`. Aceptan el esquema `celine` del proyecto Supabase autorizado o una base desechable local cuyo nombre termine en `_phase4`. Crean y retiran un esquema de prueba separado. Ejecuta `npm test` y `npm run test:e2e` desde la raíz.

## Verificación

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
openspec validate fase-2-arquitectura-estructura-base --strict
```

Playwright abre Electron y deja las capturas en `desktop/test-results`. La [entrega de la Fase 2](openspec/changes/fase-2-arquitectura-estructura-base/entrega.md) y la [consolidación modular](openspec/changes/consolidacion-arquitectura-modular/design.md) registran las decisiones técnicas.
