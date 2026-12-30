## ADDED Requirements

### Requirement: Precio individual en el formulario

El formulario MUST solicitar el precio de venta de cada variante con un máximo de dos decimales y MUST omitir el precio general.

#### Scenario: Guardar variantes

- **WHEN** se registra un producto
- **THEN** cada variante requiere su propio precio válido
- **AND** los precios históricos permanecen sin cambios
