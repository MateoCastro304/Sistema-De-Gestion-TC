# Configuración del repositorio en GitHub — pendiente

Cambios que solo puede hacer un admin del repo (Castro). Ruta: repo → **Settings**.

| # | Qué hacer | Por qué | Cómo |
| --- | --- | --- | --- |
| 1 | **Proteger `develop`**: exigir PR y que pasen los checks de la CI. Sin aprobaciones obligatorias. | Hoy se puede pushear directo a `develop` sin que nada lo verifique antes (AUD-03). El equipo acordó PRs livianos con CI obligatoria. | *Rules → Rulesets → New branch ruleset*, destino `develop`. Tildar *Require a pull request before merging* (0 aprobaciones) y *Require status checks to pass*, y agregar `openapi-contract`, `frontend`, `backend`, `backend-integration` y `docker-build`. Los checks aparecen en la lista recién después de haber corrido en un PR. |
| 2 | **Proteger `main`** igual, con los mismos checks. | Mismo motivo; está en el backlog (sección 1). | Igual que el 1, con destino `main`. |
| 3 | **Borrar las ramas ya mergeadas automáticamente.** | Se acumulan ramas viejas en el remoto (AUD-33). | *General → Pull Requests → Automatically delete head branches*. |
