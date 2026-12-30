## ADDED Requirements

### Requirement: Consulta de productos mediante ficha

El catálogo MUST mostrar cinco columnas sin acciones por fila y abrir la ficha mediante selección de fila con ratón, Enter o Espacio.

#### Scenario: Consultar y cerrar

- **WHEN** el usuario abre una fila y cierra la ficha con Escape
- **THEN** conserva búsqueda, filtros y página y recupera el foco en la fila

#### Scenario: Consultar presentaciones

- **WHEN** el producto tiene variantes
- **THEN** la ficha muestra todas con color, talla, código y precio de venta
- **AND** si falta fotografía muestra un estado vacío

#### Scenario: Editar producto

- **WHEN** un usuario autorizado guarda cambios válidos desde la ficha
- **THEN** se cierra la edición y se actualizan ficha y catálogo
- **AND** no se modifican movimientos históricos

#### Scenario: Descartar cambios

- **WHEN** el usuario intenta cerrar una edición modificada
- **THEN** se solicita confirmar el descarte

#### Scenario: Ventana estrecha

- **WHEN** el espacio disponible es reducido
- **THEN** los diálogos permiten desplazamiento interno y las acciones siguen accesibles

#### Scenario: Limpiar filtros

- **WHEN** se pulsa Limpiar filtros
- **THEN** se reinician búsqueda, categoría, marca y página
