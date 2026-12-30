# Entrega del rediseño visual de Seline

## Sistema de diseño

El componente compartido `UserProfileMenu` agrupa la inicial, el nombre, el rol y el cierre de sesión mediante el menú de Base UI. Su patrón queda registrado en la especificación permanente del sistema de diseño.

La paleta de marca conserva los seis valores oficiales. `frontend/src/theme/tokens.css` concentra sus variantes semánticas, la tipografía de escritorio, la escala de espacio y las formas de los controles. `primitives.css` reúne los estilos compartidos de controles, filtros, tablas, avisos y diálogos. `layout.css` organiza la navegación y las distribuciones de pantallas. Se mantiene la hoja de entrada de Tailwind.

| Pieza | Uso |
| --- | --- |
| `Button` | Primitiva Base UI con variantes principal, secundaria, discreta y destructiva. |
| `PageHeading` | Título, descripción breve y acciones de una vista. |
| `Pagination` | Paginación de catálogo, existencias, historial y usuarios. |
| `ViewState` | Carga, vacío y error con texto y señal visual. |
| `DetailDialog` | Detalle de producto y movimiento. Aísla el foco mientras está abierto y lo devuelve al botón que lo abrió. |

La acción principal en blanco sobre fucsia accesible tiene una relación de contraste de 7.28 a 1. El texto de apoyo sobre blanco tiene 7.31 a 1 y los bordes de campo sobre blanco, 3.07 a 1. La marca conserva el fucsia oficial para el acento visual. El panel y el acceso reutilizan la fotografía editorial local. El catálogo conserva las fotografías registradas y ofrece un marcador visual cuando falta la imagen.

## Pantallas y evidencias

| Área | Pantallas y estados recorridos |
| --- | --- |
| Acceso | Configuración inicial, inicio de sesión y error de servicio. |
| Espacio de trabajo | Navegación, sucursal activa, panel con estado real del servicio y Acerca del sistema. |
| Catálogo | Listado vacío y con datos, categorías, marcas, motivos, alta, edición, fotografía y detalle con variantes. |
| Inventario | Existencias, aumento y formulario de reducción. |
| Movimientos | Historial, filtros, detalle del movimiento y formulario de reversión. |
| Administración | Usuarios, roles y permisos. |

Las capturas originales de la versión anterior se guardaron en `desktop/test-results/redesign-before/`. Las capturas del rediseño se generan en `desktop/test-results/redesign-final/` con dimensiones de 1366 × 768 y 1280 × 720. La evidencia visual utiliza datos de los casos Playwright y PostgreSQL temporal local. La imagen de Vendy descrita en el documento no se incluyó en el adjunto disponible.

- [Comparativa de seis vistas antes y después](../../../desktop/test-results/redesign-final/comparativa.png)
- [Acceso y administración en ambas resoluciones](../../../desktop/test-results/redesign-final/revision-acceso.png)
- [Panel, información del sistema y catálogo en ambas resoluciones](../../../desktop/test-results/redesign-final/revision-catalogo.png)
- [Inventario y movimientos en ambas resoluciones](../../../desktop/test-results/redesign-final/revision-inventario.png)

Para repetir las capturas con las bases de prueba locales configuradas, ejecutar desde la raíz:

```powershell
$env:SELINE_VISUAL_EVIDENCE = '1'
npm run test:e2e
```

## Validación

- TypeScript y compilación de los tres paquetes aprobados.
- ESLint sin errores, con dos avisos sobre la integración de TanStack Table con React Compiler.
- Vitest y React Testing Library, 27 pruebas aprobadas.
- Playwright en Electron, 5 pruebas aprobadas. Se revisaron 40 capturas correspondientes a 20 vistas o estados. Se verificó que la página no desborde horizontalmente en las dimensiones de captura y que los dos diálogos devuelvan el foco a su acción de origen.
- OpenSpec en modo estricto, 9 elementos válidos. `git diff --check` sin problemas de espacios.

El alcance corresponde a la interfaz y sus pruebas. El backend, las migraciones, los contratos de API y los datos de Supabase quedan fuera del cambio. El rediseño queda para revisión. La Fase 6 requiere autorización expresa.
