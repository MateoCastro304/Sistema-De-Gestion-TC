# Configuración del repositorio en GitHub — pendiente

Cambios que solo puede hacer un admin del repo (Castro). Ruta: repo → **Settings**.

| # | Qué hacer | Por qué | Cómo |
| --- | --- | --- | --- |
| 1 | **Proteger `develop`**: exigir PR y que pasen los checks de la CI. Sin aprobaciones obligatorias. | Hoy se puede pushear directo a `develop` sin que nada lo verifique antes (AUD-03). El equipo acordó PRs livianos con CI obligatoria. | *Rules → Rulesets → New branch ruleset*, destino `develop`. Tildar *Require a pull request before merging* (0 aprobaciones) y *Require status checks to pass*, y agregar `openapi-contract`, `frontend`, `backend`, `backend-integration` y `docker-build`. Los checks aparecen en la lista recién después de haber corrido en un PR. |
| 2 | **Proteger `main`**: exigir PR, los mismos checks y la aprobación del PO o del Scrum Master; que solo ellos puedan mergear. | `main` es la versión estable, la que va a producción (acuerdo del equipo, ver `docs/CONTRIBUTING.MD`). | Igual que el 1, con destino `main` y 1 aprobación. Para que la aprobación tenga que ser de ellos: un `.github/CODEOWNERS` con sus usuarios y tildar *Require review from Code Owners*. Restringir quién aprieta el botón de merge depende del tipo de cuenta: en un repo personal (no de organización) GitHub no lo permite; revisar si aparece *Restrict updates* con lista de bypass. |
| 3 | **Borrar las ramas ya mergeadas automáticamente.** | Se acumulan ramas viejas en el remoto (AUD-33). | *General → Pull Requests → Automatically delete head branches*. |
