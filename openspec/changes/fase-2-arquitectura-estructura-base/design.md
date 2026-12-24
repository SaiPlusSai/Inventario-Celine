# Design

## Context

La Fase 1 aprobó Electron, React, TypeScript, Vite, NestJS, PostgreSQL local y Prisma para una sola laptop Windows con 8 GB de RAM. El repositorio contiene OpenSpec y las skills del proyecto.

## Goals / Non-Goals

Preparar una aplicación de escritorio que arranque localmente, con frontend y backend separados por responsabilidades, seguridad de Electron y comprobaciones reproducibles. El modelo físico de datos, autenticación y operaciones comerciales se desarrollarán en sus fases aprobadas.

## Decisions

### Estructura propuesta

- Separar aplicación de escritorio, frontend y backend en módulos del repositorio. Compartir configuración TypeScript cuando sea útil.
- Electron administra el ciclo de vida de la ventana y del backend local. El renderer utiliza una interfaz de preload limitada y validada. El backend expone REST y OpenAPI en un puerto de loopback administrado por la aplicación.
- Mantener contextIsolation habilitado, nodeIntegration deshabilitado y sandbox cuando sea compatible. Restringir navegación y apertura de ventanas externas.
- React Router organiza las rutas base. TanStack Query gestiona solicitudes. El Design System centraliza tokens aprobados y componentes reutilizables con Tailwind CSS 4, shadcn/ui y Base UI.
- Separar contratos, servicios de comunicación y componentes. React Hook Form y Zod quedan disponibles para formularios. Lucide React aporta iconos.
- Configurar ESLint, TypeScript, Vitest, React Testing Library y Playwright según sus ámbitos. Verificar visualmente las vistas base y la identidad aprobada.
- Las variables de entorno tendrán un ejemplo sin secretos y exclusiones de Git. La operación normal usará recursos locales.

## Risks / Trade-offs

La comunicación por preload y el ciclo de vida del backend requieren verificar arranque, cierre y errores. Se propone REST en loopback detrás de la interfaz controlada de Electron. La configuración y pruebas deben evitar procesos duplicados y consumo innecesario de memoria. El empaquetado final y la instalación de PostgreSQL se validan en Fase 10.

