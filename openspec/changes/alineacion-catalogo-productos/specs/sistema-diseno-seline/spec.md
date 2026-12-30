## ADDED Requirements

### Requirement: Alineación semántica del catálogo

El catálogo MUST compartir una estructura de columnas HTML entre encabezados y registros en el orden Producto, Categoría, Marca, Variantes y Precio de venta.

#### Scenario: Una variante

- **WHEN** un producto tiene una variante con precio registrado
- **THEN** Variantes muestra cantidad y atributos
- **AND** Precio de venta muestra el importe en bolivianos con dos decimales

#### Scenario: Precios diferentes

- **WHEN** las variantes tienen distintos precios
- **THEN** la columna indica Consultar ficha
- **AND** la ficha permite consultar los precios individuales

#### Scenario: Ventana estrecha

- **WHEN** el ancho disponible es reducido
- **THEN** la tabla se desplaza manteniendo la alineación y acceso a las cinco columnas

#### Scenario: Selección de fila

- **WHEN** el usuario selecciona una fila con clic, Enter o Espacio
- **THEN** se abre la ficha del producto correspondiente
