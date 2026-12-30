# Inventario-Celine

@C:\Users\refgu\.codex\RTK.md

## Estándar visual de Seline

Aplica el [estándar visual oficial de OpenSpec](openspec/specs/sistema-diseno-seline/spec.md) en toda fase actual o futura que especifique, implemente o revise interfaces. Usa el sistema de diseño centralizado de Seline para paleta, tipografía, espaciado, componentes y patrones de interacción.

Revisa los componentes existentes antes de crear otros. Integra cada componente reutilizable nuevo en el sistema de diseño y documenta sus variantes, estados e interacciones cuando corresponda. Evita estilos y patrones paralelos que contradigan el estándar.

Incluye en cada cambio de interfaz criterios verificables de consistencia visual, usabilidad, accesibilidad y adaptación a Electron en Windows a 1366 × 768 y 1280 × 720. Conserva evidencia de la revisión.

## Rendimiento

Cuando una fase afecte el arranque o los flujos de consulta, compara el rendimiento con la versión anterior usando los mismos datos de prueba. Registra tiempo de interfaz, latencia de API y PostgreSQL, carga transferida y consultas ejecutadas. Justifica ajustes de índices o del pool con evidencia y verifica la actualización de inventario tras cada escritura. Los criterios están en [OpenSpec](openspec/changes/optimizacion-rendimiento/specs/rendimiento-operativo/spec.md).
