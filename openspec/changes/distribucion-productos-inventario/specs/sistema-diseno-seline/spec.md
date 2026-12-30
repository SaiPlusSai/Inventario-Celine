## MODIFIED Requirements

### Requirement: Identidad visual y patrones compartidos

Toda pantalla, módulo, formulario, tabla, modal o componente nuevo o modificado MUST aplicar la paleta oficial y los tokens y patrones aprobados de Seline para tipografía, espaciado, jerarquía e interacción. El sistema MUST centralizar tokens, variantes y patrones y documentar en su fuente compartida cada cambio visual aprobado.

Productos MUST presentar categorías y marcas en un panel lateral compacto y el catálogo con sus acciones en el área principal. Los motivos MUST administrarse desde Inventario con los permisos existentes y seleccionarse según la dirección del movimiento.

#### Scenario: Una pantalla adopta el estándar

- **WHEN** se incorpora o modifica una pantalla
- **THEN** sus estilos y estados de interacción usan los tokens, variantes y patrones centrales de Seline
- **AND** carece de estilos o patrones locales que contradigan el estándar aprobado

#### Scenario: Filtrar y administrar el catálogo

- **WHEN** el usuario selecciona categorías o marcas
- **THEN** el catálogo muestra los productos que cumplen los filtros
- **AND** quien tiene permiso puede crear y editar los registros desde el panel

#### Scenario: Gestionar movimientos

- **WHEN** el usuario aumenta o reduce stock
- **THEN** solo se ofrecen los motivos activos correspondientes a la operación
- **AND** la administración de motivos no aparece en Productos

#### Scenario: Revisar la interfaz

- **WHEN** se usa la pantalla en las resoluciones de escritorio objetivo
- **THEN** los controles mantienen tokens Seline, foco visible y navegación por teclado
