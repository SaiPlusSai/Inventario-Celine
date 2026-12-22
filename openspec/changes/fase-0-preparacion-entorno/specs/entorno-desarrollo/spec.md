# Spec Delta

## Purpose

Establecer un entorno verificable en Windows y criterios de revisión para el desarrollo del sistema de inventario.

## ADDED Requirements

### Requirement: Verificación del entorno
El proyecto SHALL comprobar que Git, Node.js, npm, Codex CLI, OpenSpec, RTK y Caveman están disponibles y que las skills solicitadas están instaladas para Codex.

#### Scenario: Preparación en Windows
- **WHEN** se revisa el entorno de desarrollo
- **THEN** se registran las versiones, la disponibilidad de las skills y la evidencia de ejecución de las herramientas.

### Requirement: Inspección de la base de desarrollo
La fase de preparación SHALL verificar el proyecto Supabase autorizado mediante MCP y limitar la inspección a operaciones de lectura.

#### Scenario: Conexión autenticada
- **WHEN** el usuario autoriza el acceso en Supabase
- **THEN** se comprueba la identidad del proyecto y se enumeran las tablas públicas, extensiones y migraciones registradas sin modificar datos ni esquema.

### Requirement: Control de fases
Cada fase SHALL contar con propuesta, especificaciones, criterios de aceptación, tareas, evidencia e informe de entrega en OpenSpec. La implementación de una fase y el inicio de la siguiente requieren aprobación expresa.

#### Scenario: Revisión de entrega
- **WHEN** se presentan los resultados de una fase
- **THEN** el trabajo se detiene en el punto de aprobación correspondiente.

### Requirement: Validación de pantallas
Cada pantalla SHALL cumplir el estándar frontend documentado en la configuración del proyecto y contar con comprobaciones de TypeScript, ESLint, pruebas aplicables, capturas y comparación con el mockup aprobado.

#### Scenario: Cierre de una pantalla
- **WHEN** se revisa una pantalla implementada
- **THEN** se verifica el funcionamiento de sus estados e interacciones y se corrigen las discrepancias de diseño y comportamiento antes de darla por terminada.
