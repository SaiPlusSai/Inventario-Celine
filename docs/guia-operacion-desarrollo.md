# Guía de arranque y cierre de Seline

## Preparación inicial en Windows

Instalar Node.js 22.12 o superior y abrir PowerShell en la carpeta raíz de Inventario-Celine, donde están `package.json` y `package-lock.json`.

```powershell
node --version
npm --version
npm ci
```

La instalación se realiza una sola vez, o cuando cambien las dependencias. Puede requerir Internet. Electron necesita su binario instalado.

El responsable técnico debe configurar `backend/.env` con `DATABASE_URL` del PostgreSQL autorizado, con `schema=celine` y `sslmode=require` para Supabase. Consultar `backend/.env.example` para el formato. No compartir la URI ni la contraseña en capturas o mensajes. El archivo `.env` está excluido de Git.

## Encender la aplicación completa

Desde la raíz ejecutar:

```powershell
npm run dev
```

El comando compila frontend, backend y Electron. Se abrirá la ventana de escritorio y Electron iniciará NestJS automáticamente en `127.0.0.1` con un puerto libre. La interfaz se comunica con el backend mediante IPC validado. No hay que abrir otra terminal ni iniciar PostgreSQL local para usar la conexión Supabase configurada. Se requiere conexión a Internet para acceder a Supabase.

Para abrir la última compilación sin recompilar:

```powershell
npm start
```

Si hubo cambios de código, ejecutar `npm run dev` o `npm run build` antes de `npm start`.

## Apagar

Cerrar la ventana de Seline con la X. Electron cierra la API y desconecta Prisma. Si la terminal sigue ejecutando el proceso, presionar `Ctrl+C` y esperar a que vuelva el indicador de PowerShell. No es necesario apagar Supabase. No cerrar la terminal a la fuerza mientras se está guardando una operación.

## Vista independiente del frontend para desarrollo

```powershell
npm run build --workspace frontend
npm run preview --workspace frontend
```

Abrir la dirección local que muestra Vite, habitualmente `http://127.0.0.1:4173`. Detener con `Ctrl+C`. Esta vista del navegador carece del puente IPC de Electron, por lo que las operaciones autenticadas y las fotos no funcionan allí. Para operar el sistema usar Electron.

## Backend y comprobaciones

En el flujo actual Electron inicia y detiene NestJS dentro de su proceso principal. No existe un comando npm independiente de arranque del backend. Para comprobar compilación y pruebas desde la raíz:

```powershell
npm run build --workspace backend
npm run db:status --workspace backend
npm run typecheck
npm run lint
npm test
```

El estado de migraciones no inicia el servidor. Los comandos de migración y cambios de base deben ejecutarlos responsables autorizados.

## Problemas frecuentes

- Si PowerShell no reconoce `npm`, instalar Node.js y volver a abrir PowerShell.
- Si falta un módulo, ejecutar `npm ci` desde la raíz y volver a iniciar.
- Si no se abre la ventana, revisar los mensajes de la terminal y ejecutar `npm run dev`.
- Si el acceso a datos falla, verificar Internet, la configuración de `backend/.env` y la disponibilidad de Supabase. No publicar las credenciales.
- Si el puerto fijo configurado en `SELINE_API_PORT` está ocupado, cerrar la otra instancia de Seline o dejar el valor en `0`.
