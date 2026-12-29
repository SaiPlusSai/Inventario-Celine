# Spec Delta

## Purpose

Consolidar la estructura técnica sin modificar reglas de negocio aprobadas.

## ADDED Requirements

### Requirement: Paquetes y límites
El repositorio SHALL mantener frontend, backend y desktop como paquetes privados con un único lock raíz. El backend SHALL separar la presentación HTTP del arranque y exponer únicamente su contrato público.

#### Scenario: Compilación por paquete
- **WHEN** se compilan los paquetes mediante npm Workspaces
- **THEN** cada salida se genera en su paquete y el arranque integrado utiliza esas salidas.

### Requirement: Comunicación del renderer
El renderer SHALL acceder a operaciones privilegiadas mediante el contrato limitado de preload y SHALL mantener centralizada la comunicación de estado.

#### Scenario: Consulta local
- **WHEN** el renderer consulta el estado en Electron
- **THEN** recibe el resultado mediante IPC validado sin acceso directo a Node.

### Requirement: Verificación estructural
El proyecto SHALL conservar las pruebas existentes y permitir su ejecución desde la raíz y por paquete según corresponda.

#### Scenario: Validación integrada
- **WHEN** se ejecutan las comprobaciones documentadas
- **THEN** tipos, lint, pruebas, compilaciones, Electron y OpenSpec se verifican sin modificar las especificaciones de negocio.
