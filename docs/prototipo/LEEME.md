# Prototipo · Castro Tornería (versión 3.3, igual a la app)

Esta es la única versión del prototipo en el repo. Las anteriores (V3, V3.1 y 3.2) se borraron para que no se mezclen.

La versión 3.3 deja el prototipo igual a la app (`frontend/`) al cierre del Sprint 3, en lo visual y en el comportamiento, para arrancar el próximo sprint desde ahí. Las pantallas que todavía no están en la app (Consultar cotizaciones, detalle de la solicitud, detalle de la cotización y emitir) siguen como estaban.

## Cómo verlo

Abrí **`Castro Torneria - Prototipo (un solo archivo) V3.3.html`** con doble clic. Trae todo adentro (código, fotos, fuente y librerías).

- Para ingresar: en la pantalla de ingreso, «Solo prototipo · Ingresar con roles» (elegí uno o varios roles), o en la barra oscura "Prototipo" **Sesión › Ingresar como…**. Contraseña de todos: **Castro1977**.
- La barra "Prototipo" también simula estados de listados, 404/Error, sesión expirada, "Sin EC activos" y "API del dólar caída".
- Los datos viven en memoria: al recargar vuelven a los de ejemplo ("Reiniciar datos" hace lo mismo).
- La fecha del sistema está fija en el viernes 20/11/2026 para que los ejemplos de las historias den exacto.

## Qué hay en `fuente/`

- `Castro Tornería - Prototipo.dc.html`: el prototipo editable (pantallas + lógica en la clase `Component` al final). Es el mismo archivo que `project/Prototipo.dc.html` del lienzo de diseño.
- `support.js`: motor que hace funcionar el `.dc.html`. Para verlo desde la fuente hay que servir la carpeta (por ejemplo `npx serve fuente`) y abrir el `.dc.html`; con doble clic el navegador bloquea los scripts.
- `assets/`: logos y fotos del taller, imágenes del visor de archivos, `visor-3d.js` (three.js) y `modelo-camisa.js` (modelo 3D de ejemplo).
- `CONTEXTO.md`: cómo está armado, qué cambió en la 3.3 para seguir a la app, reglas de negocio, datos de ejemplo y decisiones.
