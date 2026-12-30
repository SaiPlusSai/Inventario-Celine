## MODIFIED Requirements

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
