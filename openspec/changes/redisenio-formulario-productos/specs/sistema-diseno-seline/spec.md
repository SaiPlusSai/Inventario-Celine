## ADDED Requirements

### Requirement: Formulario de productos comprensible

El editor MUST separar información general y Variantes y presentaciones, asociar ayudas a los campos y mostrar cada combinación de color y talla en una tarjeta numerada. El modal de creación MUST mantener visibles Cancelar y Guardar producto mientras se desplaza el contenido.

#### Scenario: Registrar variantes

- **WHEN** el usuario añade o elimina una variante nueva
- **THEN** las tarjetas se actualizan y mantienen sus campos y ayudas
- **AND** el precio específico opcional respeta la precisión monetaria existente

#### Scenario: Consultar la explicación

- **WHEN** el usuario abre el formulario
- **THEN** puede consultar la explicación de las variantes y las ayudas de cada campo
- **AND** puede alcanzar las acciones con teclado en 1280 × 720 y 1366 × 768

#### Scenario: Guardar o cancelar

- **WHEN** el usuario guarda un producto válido o cancela
- **THEN** el modal se cierra y el catálogo conserva su contexto
- **AND** al guardar se actualiza el catálogo
