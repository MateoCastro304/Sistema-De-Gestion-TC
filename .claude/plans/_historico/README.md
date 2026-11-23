# Planes históricos y casos de prueba del harness

Planes de HU anteriores al harness actual. No se usan como plantilla: sirven para **probar el harness**.
Cada vez que se cambia una regla, un agente o un hook, se corre uno de estos casos y se compara: ¿encontró
los desvíos? ¿cubrió los escenarios? ¿cuántos tokens usó?

| Archivo | Qué es |
| --- | --- |
| `flujo-hu-backend.md` | La regla anterior (un solo archivo con todo el flujo). Reemplazada por `rules/backend.md`, `rules/backend-tests.md` y la skill `implementar-hu-backend`. |
| `tests-cu09-registrar-tipo-de-proceso.md` | Plan escenario → test de HU-09. |
| `tests-cu10-modificar-tipo-de-proceso.md` | Plan escenario → test de HU-10. |
| `tests-cu11-consultar-tipo-de-proceso.md` | Plan escenario → test de HU-11. |

## Casos de prueba

Las HU están en `docs/dominio/historias-de-usuario/sprint2/` y el código, cerrado, en
`backend/src/subsystems/technical-catalog/`.

### HU-09 — Registrar tipo de proceso

Escenarios que un analista tiene que encontrar:
- duplicado sin distinguir mayúsculas, acentos ni espacios repetidos (`409 PROCESS_TYPE_NAME_TAKEN` con
  `details` en `name`);
- un error **por campo** cuando hay varios precios inválidos a la vez;
- campo no declarado en el cuerpo → `400`;
- el alta guarda como creador al usuario de la sesión;
- `GET /exchange-rate`: fresca, vencida con fuente OK, vencida con fuente caída, y `502
  EXCHANGE_RATE_UNAVAILABLE` sin cotización previa.

### HU-10 — Modificar tipo de proceso

- cambiar ambos precios genera **un solo** registro de historial;
- sin cambios → `200`, mismo `updatedAt`, sin historial y sin escribir;
- cuerpo `{}` → `400` "Enviá al menos un campo para modificar.";
- el nombre propio no choca consigo mismo; el de otro sí (`409`);
- D-52: `exchangeRate` sin cambio de precio se ignora;
- carrera entre dos PATCH: el `UPDATE` condicional no escribe y se reintenta;
- usuario de la sesión dado de baja → `401`, nada cambia.

Desvío para plantar al probar el revisor: un `if (state === …)` o una regla del negocio en el caso de uso
en vez de en la entidad, o un `details` incompleto en el `409`.

### HU-11 — Consultar tipo de proceso

- búsqueda sin distinguir mayúsculas ni acentos (`search=TORNO`, `tórno`);
- sin resultados → `200` con `items: []` y `total: 0`;
- historial del más reciente al más antiguo, y vacío para un tipo sin cambios;
- `400 INVALID_PATH_PARAMETER` con `details[{ field: "processTypeId" }]`;
- `page=0`, `limit=0`, `limit=101` y parámetro desconocido → `400 VALIDATION_ERROR`.

Comparación para el autor-tests: `backend/test/modules/technical-catalog/process-type/`.

### Coberturas compartidas

En las tres, `401` y `403` los cubre `backend/test/modules/identity/authorization.int.spec.ts`. Un plan
correcto lo cita como "ya cubierto" en vez de repetirlo.
