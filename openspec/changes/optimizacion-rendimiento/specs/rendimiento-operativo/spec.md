## ADDED Requirements

### Requirement: Lecturas acotadas y caché por sucursal

Las pantallas MUST recuperar las páginas y relaciones requeridas para la operación visible. Las consultas de inventario MUST respetar el alcance de la sucursal activa. Una operación confirmada MUST actualizar las lecturas afectadas y descartar páginas previas que pudieran mostrar existencias o movimientos desactualizados.

#### Scenario: Cambiar de sucursal

- **WHEN** el usuario cambia la sucursal activa
- **THEN** la navegación permanece disponible y la vista consulta los datos de la nueva sucursal
- **AND** las existencias de la sucursal anterior quedan fuera de la vista de destino

### Requirement: Evidencia técnica de rendimiento

Cada fase que cambie flujos de consulta o arranque MUST comprobar el tiempo de respuesta, las consultas ejecutadas y el tamaño de los resultados con datos de prueba representativos. Cualquier cambio de índices, pool o transacciones MUST justificarse con mediciones y conservar las garantías del inventario.

#### Scenario: Evaluar un cambio de rendimiento

- **WHEN** se revise un cambio que afecte un flujo medido
- **THEN** se comparan base y resultado con el mismo conjunto de datos y se documentan entorno y límites
- **AND** se distinguen la latencia de conexión, el trabajo en PostgreSQL, la respuesta de la API y el tiempo observable en la interfaz
