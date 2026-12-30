## ADDED Requirements

### Requirement: Configuración y estado del sistema

La interfaz MUST ofrecer una ruta de Configuración desde el sidebar con un icono de ajustes y presentar allí el estado del servicio local y la acción Verificar conexión. La pantalla MUST utilizar los componentes y tokens oficiales de Seline y permitir organizar futuras secciones sin mostrar opciones aún inexistentes.

#### Scenario: Consultar el servicio

- **WHEN** el usuario abre Configuración
- **THEN** ve Estado del sistema con su estado de carga, disponibilidad o error
- **AND** puede verificar la conexión nuevamente

#### Scenario: Consultar el panel

- **WHEN** el usuario abre Panel de trabajo
- **THEN** la tarjeta Estado del sistema está ausente
