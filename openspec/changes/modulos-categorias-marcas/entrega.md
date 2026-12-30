# Verificación

Se ejecutó Electron en Windows con una base PostgreSQL temporal aislada.

- TypeScript y compilación de frontend, backend y desktop correctos.
- ESLint sin errores y con dos advertencias previas de TanStack Table.
- La prueba de API verificó lectura, eliminación de registros libres, rechazo de registros asociados y permisos de consulta.
- Playwright recorrió las rutas independientes, los formularios, el detalle, los filtros de productos y el acceso de solo lectura.
- Las capturas corresponden a la aplicación compilada en ambas resoluciones objetivo y contienen datos de prueba aislados.

## Evidencia

- [Productos](evidencia/productos-1280x720.png)
- [Categorías](evidencia/categorias-1280x720.png)
- [Marcas](evidencia/marcas-1280x720.png)
- Las capturas de 1366 × 768 se conservan en la misma carpeta.
