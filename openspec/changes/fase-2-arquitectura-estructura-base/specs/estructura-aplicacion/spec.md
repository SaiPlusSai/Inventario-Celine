# Spec Delta

## Purpose

Definir los criterios de la estructura base de escritorio y su comunicación local segura.

## ADDED Requirements

### Requirement: Arranque local
La aplicación SHALL iniciar una ventana Electron con el renderer React y el backend NestJS local, y gestionar su cierre.

#### Scenario: Inicio correcto
- **WHEN** se inicia la aplicación de desarrollo
- **THEN** la ventana carga el frontend y puede consultar el estado del backend local.

#### Scenario: Backend no disponible
- **WHEN** falla el arranque del backend
- **THEN** la aplicación informa el error sin presentar una conexión exitosa.

### Requirement: Seguridad de Electron
El renderer SHALL funcionar con contextIsolation habilitado y nodeIntegration deshabilitado. Las operaciones IPC SHALL pasar por una interfaz de preload limitada con validación.

#### Scenario: Operación IPC inválida
- **WHEN** el renderer solicita una operación fuera del contrato permitido
- **THEN** la solicitud se rechaza.

### Requirement: API y estructura modular
El backend SHALL exponer una API REST local documentada mediante OpenAPI. El repositorio SHALL separar escritorio, presentación, servicios y backend con TypeScript estricto.

#### Scenario: Consultar estado
- **WHEN** el frontend solicita el estado del backend
- **THEN** recibe una respuesta documentada a través de la comunicación local.

### Requirement: Identidad visual
El frontend SHALL usar tokens centralizados con la identidad aprobada de Seline Colección de Melvi Franco y componentes accesibles reutilizables.

#### Scenario: Renderizar la estructura base
- **WHEN** se abre una ruta base
- **THEN** se aplican los tokens aprobados y la navegación permite acceder a la vista.

### Requirement: Verificación de calidad
El proyecto SHALL disponer de comprobaciones de tipos, lint y pruebas adecuadas al frontend, backend y escritorio.

#### Scenario: Verificar estructura base
- **WHEN** se ejecutan las comprobaciones documentadas
- **THEN** se pueden verificar tipos, lint y pruebas de arranque y comunicación.

