## ADDED Requirements

### Requirement: Creación modal de productos

Productos MUST abrir su formulario de creación en un diálogo centrado de Seline, con fondo oscurecido, cierre, cancelación y guardado. El cuerpo MUST desplazarse internamente cuando el formulario exceda la altura disponible.

#### Scenario: Cancelar o cerrar

- **WHEN** el usuario cancela o cierra el diálogo
- **THEN** el catálogo conserva sus filtros y posición de página
- **AND** el foco retorna a Nuevo producto

#### Scenario: Guardar

- **WHEN** el usuario guarda un producto válido
- **THEN** el diálogo se cierra y el catálogo se actualiza

#### Scenario: Variantes y accesibilidad

- **WHEN** el usuario agrega variantes o navega por teclado
- **THEN** puede retirar las variantes añadidas y alcanzar todas las acciones mediante el desplazamiento interno
- **AND** el diálogo mantiene el foco y aplica el estándar visual de Seline en 1280 × 720 y 1366 × 768
