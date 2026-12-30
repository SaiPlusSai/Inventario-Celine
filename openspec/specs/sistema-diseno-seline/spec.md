# Sistema de diseño de Seline

## Purpose

Establecer el estándar visual permanente de Inventario-Celine y aplicarlo a cualquier trabajo de interfaz en fases actuales y futuras. El sistema de diseño centralizado es la fuente única de verdad para la presentación de Seline.

| Color de marca | Valor | Uso semántico |
| --- | --- | --- |
| Fucsia | `#E6007E` | Acciones principales y elementos activos |
| Rojo | `#E52335` | Acciones destructivas y estados de error |
| Ciruela | `#291B28` | Navegación, contraste y superficies oscuras |
| Rosa claro | `#FFF5F8` | Fondo general |
| Rosa pastel | `#F9DCE9` | Superficies y resaltados suaves |
| Blanco | `#FFFFFF` | Tarjetas y superficies principales |

Se permiten tonos complementarios y variantes semánticas centralizadas para garantizar legibilidad y contraste. La tipografía, la escala de espaciado y los detalles de interacción definitivos de la renovación se regirán por los valores aprobados en el sistema de diseño.

## Requirements

### Requirement: Perfil de usuario en navegación

El perfil autenticado MUST usar un control compacto anclado al fondo del sidebar con avatar circular, nombre y chevron. El menú compartido MUST mostrar el rol real y la acción de cerrar sesión. El control MUST ofrecer estados hover, foco y activo con tokens de Seline.


#### Scenario: Consultar el perfil

- **WHEN** el usuario autenticado abre el perfil
- **THEN** puede consultar su rol y cerrar sesión

### Requirement: Popover de perfil compacto

El menú MUST abrirse como popover encima del perfil sin desplazar la navegación. El rol se presenta en una línea con tipografía secundaria, sin encabezado. La única acción se muestra compacta tras un divisor sutil, con espaciado y bordes discretos.

#### Scenario: Abrir el popover

- **WHEN** se abre el perfil
- **THEN** el menú aparece sobre el control y conserva los estados de foco y selección

#### Scenario: Abrir y cerrar el perfil

- **WHEN** el usuario abre el menú con teclado o puntero
- **THEN** puede consultar su rol y cerrar sesión
- **AND** Escape o un clic exterior cierran el menú y el foco de teclado retorna al disparador

### Requirement: Identidad visual y patrones compartidos

Toda pantalla, módulo, formulario, tabla, modal o componente nuevo o modificado MUST aplicar la paleta oficial y los tokens y patrones aprobados de Seline para tipografía, espaciado, jerarquía e interacción. El sistema MUST centralizar tokens, variantes y patrones y documentar en su fuente compartida cada cambio visual aprobado.

Productos, Categorías y Marcas MUST ser módulos independientes con rutas propias y enlaces del mismo nivel en la navegación principal. Productos MUST contener su catálogo y filtros. La administración de categorías y marcas MUST permanecer en sus pantallas respectivas. Los futuros módulos independientes MUST usar el patrón de navegación principal de Seline.

La navegación MUST conservar estados activos y foco visible. Los motivos MUST administrarse desde Inventario con los permisos existentes.

#### Scenario: Administrar categorías y marcas

- **WHEN** el usuario abre Categorías o Marcas
- **THEN** consulta su tabla, búsqueda y detalle
- **AND** quien tiene permiso puede crear, editar y confirmar la eliminación de registros sin productos asociados
- **AND** los registros asociados se conservan y la API rechaza su eliminación

#### Scenario: Navegar al catálogo

- **WHEN** el usuario abre Productos
- **THEN** encuentra el catálogo y sus filtros sin paneles de administración ni submenús

#### Scenario: Gestionar movimientos

- **WHEN** el usuario aumenta o reduce stock
- **THEN** solo se ofrecen los motivos activos correspondientes a la operación
- **AND** la administración de motivos no aparece en Productos

#### Scenario: Una pantalla adopta el estándar

- **WHEN** se incorpora o modifica una pantalla
- **THEN** sus estilos y estados de interacción usan los tokens, variantes y patrones centrales de Seline
- **AND** carece de estilos o patrones locales que contradigan el estándar aprobado

### Requirement: Reutilización y evolución de componentes

El equipo MUST revisar los componentes existentes antes de crear otros. Una necesidad que exceda los componentes disponibles MUST resolverse mediante una extensión coherente o un componente integrado al sistema de diseño. Cuando corresponda, su documentación MUST cubrir propósito, variantes, estados e interacción por teclado.

#### Scenario: Existe un componente para la interacción

- **WHEN** un cambio requiere un control con comportamiento ya cubierto por el sistema
- **THEN** la implementación reutiliza el componente compartido y su variante pertinente

#### Scenario: Se introduce un componente reutilizable

- **WHEN** el sistema de diseño carece de un componente que cubra la necesidad
- **THEN** se integra el nuevo componente en el sistema compartido con los tokens y patrones aprobados
- **AND** se documenta su uso cuando corresponda

### Requirement: Criterios de aceptación para cambios de interfaz

Toda especificación que incluya interfaces MUST referenciar este estándar e incorporar criterios verificables de consistencia visual, usabilidad, accesibilidad y adaptación a las resoluciones objetivo de escritorio. La validación MUST incluir evidencia visual y funcional en Electron en Windows a 1366 × 768 y 1280 × 720.

#### Scenario: Revisión de una interfaz en escritorio

- **WHEN** se valida el cambio antes de dar por terminada la pantalla
- **THEN** se revisan capturas en las dos resoluciones objetivo y se comprueba que las acciones principales son visibles o alcanzables y que los controles siguen siendo legibles
- **AND** se comprueban navegación por teclado, foco visible, contraste y los estados de interacción que apliquen, como carga, vacío, error y confirmación
- **AND** los resultados quedan registrados junto con los criterios de aceptación del cambio

Productos MUST presentar categorías y marcas en un panel lateral compacto y el catálogo con sus acciones en el área principal. Los motivos MUST administrarse desde Inventario con los permisos existentes y seleccionarse según la dirección del movimiento.

#### Scenario: Filtrar y administrar el catálogo

- **WHEN** el usuario selecciona categorías o marcas
- **THEN** el catálogo muestra los productos que cumplen los filtros
- **AND** quien tiene permiso puede crear y editar los registros desde el panel

#### Scenario: Gestionar movimientos

- **WHEN** el usuario aumenta o reduce stock
- **THEN** solo se ofrecen los motivos activos correspondientes a la operación
- **AND** la administración de motivos no aparece en Productos
