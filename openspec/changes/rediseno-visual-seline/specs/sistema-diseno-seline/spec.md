## ADDED Requirements

### Requirement: Aplicación del sistema visual a las pantallas existentes

El frontend MUST aplicar el sistema de diseño de Seline al acceso, al panel de trabajo, a productos, a inventario, a movimientos, a administración de acceso y a la información del sistema. MUST conservar acciones, datos, validaciones y permisos existentes.

#### Scenario: Operación en las resoluciones objetivo

- **WHEN** el operador recorre estas pantallas en Electron para Windows a 1366 × 768 y 1280 × 720
- **THEN** puede distinguir y alcanzar los controles principales y leer los datos sin desplazamiento horizontal de toda la página
- **AND** las tablas anchas permiten desplazamiento en su propio contenedor
- **AND** los diálogos mantienen el foco durante su uso y lo devuelven al control de origen al cerrar

#### Scenario: Presentación de fotografías y estados

- **WHEN** el sistema muestra un producto con o sin fotografía local o una pantalla en carga, vacío o error
- **THEN** presenta una imagen local o una alternativa visual y comunica el estado con los componentes compartidos que correspondan
