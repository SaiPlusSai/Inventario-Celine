# Entrega de la Fase 3

La aprobación formal del plan y de la implementación consta en `design.md`. El modelo y la migración están en `backend/prisma/`. Los límites transaccionales, el cliente y la validación monetaria están en `backend/src/infrastructure/`.

| Criterio | Evidencia |
| --- | --- |
| Esquema reproducible | `db:validate` y dos ejecuciones de `db:deploy` sobre PostgreSQL 17.12 local. La primera aplicó `202612280001_initial`. La segunda devolvió cero migraciones pendientes. |
| Máximo de dos decimales | `persistence.test.ts` comprueba la conservación de `10.25`, el rechazo de `10.125` y `10.250` y la restricción SQL aplicada a costos y precios. |
| Saldos y concurrencia | Dos clientes compiten por cinco unidades. Se confirma un retiro de cuatro y el saldo, historial y tramo FIFO reflejan ese único retiro. |
| Trazabilidad | Se verifica recepción de siete unidades de diez, rechazo del exceso, FIFO por fecha y secuencia original, intercambio atómico, devolución y reversión vinculadas, e incidencia con confirmación de costo protegida y auditada. |

La verificación usa una instancia desechable en loopback. La operación con usuarios, permisos por sucursal y alertas de recepción pendiente se incorpora en sus fases. En esta fase el pendiente queda consultable desde la persistencia. Las pruebas cubren reversiones de entradas y salidas simples. El mecanismo admite también reversiones de ventas. Las correcciones de operaciones enlazadas requieren coordinar sus movimientos en el flujo de inventario.

## Resultados de ejecución

- `npm ci --offline --no-audit --no-fund` instaló 447 paquetes. La ejecución ordinaria de `npm ci` quedó esperando al registro npm y se sustituyó por la ejecución desde caché.
- TypeScript, ESLint y la compilación de los tres workspaces finalizaron correctamente.
- `npm test` pasó 24 pruebas con PostgreSQL configurado, incluidas 16 de persistencia y precisión monetaria. La ejecución específica `npm run test:db --workspace backend` también pasó sus 16 casos.
- Playwright pasó sus dos pruebas de arranque y fallo de Electron. OpenSpec pasó la validación estricta de la Fase 3.
- Una repetición adicional de `db:deploy` conservó los conteos de la base con datos de prueba, con 55 movimientos, 41 tramos y 36 existencias. La instancia temporal se detuvo después de verificarla.

## Aprobación del cierre

El usuario aprobó formalmente el cierre de la Fase 3 y autorizó presentar el plan de la Fase 4. La implementación de la Fase 4 requiere su aprobación expresa.
