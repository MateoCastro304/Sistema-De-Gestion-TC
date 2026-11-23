# HU-40 — Registrar Baja de Material (CU-40)

> ⚠️ **HU DE EJEMPLO.** Inventada para probar el harness de IA (`/implementar-hu-backend`). No es una
> historia aprobada por el negocio ni forma parte de ningún sprint. **Se borra** (junto con la carpeta
> `ejemplo/`) cuando termine la prueba, o antes de cargar la HU-40 real.
>
> **Fuente de verdad del contrato para esta HU:** la sección **"Contrato (ejemplo)"** al final de este
> archivo. Reemplaza al contrato vigente solo para esta HU: el contrato vigente no tiene la baja de
> materiales.

**Jira:** — · **Sprint:** ejemplo

## Historia de usuario

- Como Administrativo Técnico (o Encargado de Cotización, que hereda sus permisos),
- Quiero dar de baja un material que ya no se trabaja,
- Para que no aparezca al presupuestar ni en el listado, sin perder los datos de las cotizaciones donde se usó.

**Endpoints:** `DELETE /materials/{materialId}`; cambian `GET /materials`, `GET /materials/names` y
`POST /materials`.
**Rol:** AT o EC.

## Escenarios

### Escenario 1: Baja exitosa

- Dado que existe el material activo "Acero" con calidad "1045",
- Cuando el Administrativo Técnico selecciona "Dar de baja" y confirma,
- Entonces el sistema lo da de baja,
  - Y deja de aparecer en el listado de materiales.
- **API:** `204 No Content`, sin cuerpo. El material queda con `is_active = false` y `updated_at` nuevo; la
  fila no se borra.

### Escenario 2: Material ya dado de baja

- Dado que el material "Acero 1045" ya fue dado de baja,
- Cuando se intenta darlo de baja otra vez,
- Entonces el sistema informa "El material ya está dado de baja." y no cambia nada.
- **API:** `409 MATERIAL_INACTIVE`, sin `details`. `updated_at` no cambia.

### Escenario 3: Material inexistente

- Dado que no existe un material con ese identificador,
- Cuando se intenta darlo de baja,
- Entonces el sistema informa "No se encontró el material solicitado."
- **API:** `404 MATERIAL_NOT_FOUND`.

### Escenario 4: Identificador inválido

- Dado que el identificador no es un número entero positivo (`abc`, `1.5`),
- Cuando se intenta dar de baja,
- Entonces el sistema lo rechaza.
- **API:** `400 INVALID_PATH_PARAMETER`, con `details` sobre `materialId`.

### Escenario 5: El listado y la lista de nombres no muestran los dados de baja

- Dado que existen "Acero 1045" (dado de baja) y "Acero 4140" y "Bronce SAE 65" (activos),
- Cuando el Administrativo Técnico abre el listado de materiales,
- Entonces ve "Acero 4140" y "Bronce SAE 65", y no "Acero 1045",
  - Y el `total` cuenta solo los activos,
  - Y el campo "Material" del formulario sigue ofreciendo "Acero", porque queda un "Acero" activo.
- Y si se da de baja también "Bronce SAE 65", "Bronce" deja de aparecer en la lista de nombres.

### Escenario 6: Alta de un material igual a uno dado de baja

- Dado que "Acero 1045" está dado de baja,
- Cuando el Administrativo Técnico registra "acero" con calidad " 1045 ",
- Entonces el sistema reactiva el material existente en vez de crear otro,
  - Y vuelve a aparecer en el listado.
- **API:** `201 Created` con el material reactivado: **mismo `id`** y su `createdAt` original.

### Escenario 7: Dos bajas al mismo tiempo

- Dado que dos usuarios dan de baja el mismo material activo a la vez,
- Entonces una baja se registra y la otra recibe "El material ya está dado de baja.".
- **API:** una `204` y una `409 MATERIAL_INACTIVE`.

### Escenario 8: Usuario sin permiso

- Dado que el usuario no tiene el rol Administrativo Técnico ni Encargado de Cotización,
- Cuando intenta dar de baja un material,
- Entonces el sistema lo deniega con "No tenés permisos para realizar esta operación." y no cambia nada.
- **API:** `403 FORBIDDEN`. Sin sesión: `401 UNAUTHENTICATED`.

## Reglas del contrato

- La baja es lógica: el material no se borra (las cotizaciones futuras pueden referenciarlo).
- La baja se expone con `DELETE`, aunque sea lógica.
- Un material dado de baja no aparece en `GET /materials` ni cuenta en su `total`, y su nombre no aparece en
  `GET /materials/names` salvo que haya otro material activo con ese nombre.
- La combinación nombre + calidad sigue siendo única entre activos e inactivos (D-36): por eso el alta de un
  material igual a uno dado de baja lo reactiva (escenario 6).

## Fuera de alcance

- Restaurar un material sin volver a darlo de alta (no hay endpoint de restauración).
- Impedir la baja de un material usado en cotizaciones: todavía no existen las cotizaciones (CU-14).
- Ver los materiales dados de baja en el listado (no hay filtro por estado).

---

## Contrato (ejemplo)

Agrega a la sección **3.6 Materiales** del contrato vigente lo siguiente. Todo lo demás de 3.6 (recurso,
`POST`, `GET /materials`, `GET /materials/names`, sobre de error) sigue igual.

### `DELETE /materials/{materialId}`

Da de baja un material (CU-40). **Autenticación requerida:** Sí. **Rol requerido:** `AT` o `EC`.

**Parámetros de ruta**

| Parámetro    | Tipo    | Restricciones           |
| ------------ | ------- | ----------------------- |
| `materialId` | Integer | Entero positivo (> 0)   |

**Efectos:** pone `is_active = false` y actualiza `updated_at`. No borra la fila. Un pedido rechazado no
escribe nada. Dos bajas simultáneas del mismo material: la primera responde `204` y la segunda `409`
(la escritura es condicional: solo da de baja si está activo).

**Respuestas**

**`204 No Content`**, sin cuerpo.

**`400 Bad Request`**

```json
{
	"statusCode": 400,
	"error": "Bad Request",
	"code": "INVALID_PATH_PARAMETER",
	"message": "El identificador del material no es válido.",
	"path": "/api/materials/abc",
	"timestamp": "2026-10-15T13:20:00.000Z",
	"details": [
		{
			"field": "materialId",
			"message": "Debe ser un número entero válido."
		}
	]
}
```

**`401 Unauthorized`**: `ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED` o `UNAUTHENTICATED`.

**`403 Forbidden`**: `FORBIDDEN`.

**`404 Not Found`**

```json
{
	"statusCode": 404,
	"error": "Not Found",
	"code": "MATERIAL_NOT_FOUND",
	"message": "No se encontró el material solicitado.",
	"path": "/api/materials/99",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

**`409 Conflict`**

```json
{
	"statusCode": 409,
	"error": "Conflict",
	"code": "MATERIAL_INACTIVE",
	"message": "El material ya está dado de baja.",
	"path": "/api/materials/14",
	"timestamp": "2026-10-15T13:20:00.000Z"
}
```

Orden de los chequeos: `401` → `400` (identificador) → `403` → `404` → `409`.

### Cambios en los endpoints existentes

- **`GET /materials`:** devuelve solo materiales activos; `total` cuenta solo activos. La forma de la
  respuesta no cambia (el recurso material **no** expone `isActive`).
- **`GET /materials/names`:** devuelve los nombres que tienen al menos un material activo.
- **`POST /materials`:** si ya existe un material **dado de baja** con el mismo nombre y calidad (mismo
  criterio de comparación que D-36), lo reactiva (`is_active = true`, `updated_at` nuevo) y responde
  `201 Created` con ese material: mismo `id`, su `name` y `quality` guardados y su `createdAt` original. Si
  el existente está **activo**, sigue respondiendo `409 MATERIAL_ALREADY_EXISTS` como hasta ahora.

### Catálogo de errores (agregados)

| Código               | HTTP | Situación                                   |
| -------------------- | ---- | ------------------------------------------- |
| `MATERIAL_NOT_FOUND` | 404  | Material inexistente                        |
| `MATERIAL_INACTIVE`  | 409  | Dar de baja un material ya dado de baja     |
