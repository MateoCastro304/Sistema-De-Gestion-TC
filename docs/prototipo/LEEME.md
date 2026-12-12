# Prototipo · Castro Tornería (Sprints 1, 2 y 3)

## Cómo verlo

Abrí **`Castro Tornería - Prototipo (un solo archivo).html`** con doble clic. Trae todo adentro (código, fotos y librerías); solo usa internet para la fuente Montserrat de Google Fonts.

- Para ingresar: elegí un usuario en la barra oscura "Prototipo" (**Sesión › Ingresar como…**). Contraseña de todos: **Castro1977**.
- La barra "Prototipo" también simula estados de listados, 404/Error, sesión expirada, "Sin EC activos" y "API del dólar caída".
- Los datos viven en memoria: al recargar vuelven a los de ejemplo ("Reiniciar datos" hace lo mismo).
- La fecha del sistema está fija en el viernes 20/11/2026 para que los ejemplos de las historias den exacto.

## Qué hay en `fuente/`

- `Castro Tornería - Prototipo.dc.html`: el prototipo editable (pantallas + lógica en la clase `Component` al final).
- `support.js`: motor que hace funcionar el `.dc.html`. Para verlo desde la fuente hay que servir la carpeta (por ejemplo `npx serve fuente`) y abrir el `.dc.html`; con doble clic el navegador bloquea los scripts.
- `assets/`: logos y fotos del taller.
- `CONTEXTO.md`: cómo está armado, reglas de negocio implementadas, datos de ejemplo y decisiones.

Los supuestos del Sprint 3 para el contrato de la API están en `docs/Supuestos Sprint 3.md` del proyecto de diseño.
