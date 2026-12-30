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

#### Scenario: Abrir y cerrar el perfil

- **WHEN** el usuario abre el menú con teclado o puntero
- **THEN** puede consultar su rol y cerrar sesión
- **AND** Escape o un clic exterior cierran el menú y el foco de teclado retorna al disparador

### Requirement: Identidad visual y patrones compartidos

Toda pantalla, módulo, formulario, tabla, modal o componente nuevo o modificado MUST aplicar la paleta oficial y los tokens y patrones aprobados de Seline para tipografía, espaciado, jerarquía e interacción. El sistema MUST centralizar tokens, variantes y patrones y documentar en su fuente compartida cada cambio visual aprobado.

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
