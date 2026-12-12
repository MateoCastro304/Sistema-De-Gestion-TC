// Casos del hook de cierre (verificacion-pendiente.mjs): [nombre, evento, espera, escenario].
// Cada escenario es un repo git temporal con backend/src/a.ts y frontend/src/b.ts modificados; correr.mjs
// lo arma. Lo que cambia entre escenarios es qué áreas anotó la sesión y qué marcas hay.

const stop = (extra = {}) => ({ hook_event_name: 'Stop', session_id: 's1', stop_hook_active: false, ...extra });

export const casosCierre = [
  ['la sesión no tocó backend', stop(), 'permite', 'cierre-sin-sesion'],
  ['tocó backend y no verificó', stop(), 'bloquea', 'cierre-sin-marca'],
  ['segundo intento (stop_hook_active)', stop({ stop_hook_active: true }), 'permite', 'cierre-sin-marca'],
  ['verificación completa al día', stop(), 'permite', 'cierre-completa'],
  ['archivo nuevo después de verificar', stop(), 'bloquea', 'cierre-archivo-nuevo'],
  ['verificación rápida sin HU en curso', stop(), 'permite', 'cierre-rapida-sin-hu'],
  ['rápida con la HU a mitad de un paso', stop(), 'bloquea', 'cierre-rapida-hu-en-curso'],
  ['rápida con la HU esperando aprobación', stop(), 'permite', 'cierre-rapida-hu-esperando'],
  ['otra sesión tocó backend, esta no', stop({ session_id: 'otra' }), 'permite', 'cierre-sin-marca'],
  // Frontend
  ['tocó frontend y no verificó', stop(), 'bloquea', 'cierre-front-sin-marca'],
  ['frontend con verificación completa al día', stop(), 'permite', 'cierre-front-completa'],
  ['frontend: la marca del backend no lo cubre', stop(), 'bloquea', 'cierre-front-solo-marca-back'],
  ['frontend: rápida sin HU en curso', stop(), 'permite', 'cierre-front-rapida-sin-hu'],
  ['frontend: rápida con la HU de front a mitad de un paso', stop(), 'bloquea', 'cierre-front-rapida-hu-en-curso'],
  ['frontend: rápida con la HU de front esperando aprobación', stop(), 'permite', 'cierre-front-rapida-hu-esperando'],
  ['frontend: una HU de back en curso no frena la rápida del front', stop(), 'permite', 'cierre-front-rapida-hu-back-en-curso'],
  ['frontend: archivo nuevo después de verificar', stop(), 'bloquea', 'cierre-front-archivo-nuevo'],
  ['tocó las dos áreas y solo verificó backend', stop(), 'bloquea', 'cierre-ambas-solo-back'],
  ['tocó las dos áreas y verificó las dos', stop(), 'permite', 'cierre-ambas-verificadas'],
  // Frontend: commitear lo verificado no invalida la marca; borrar un archivo, sí.
  ['frontend: commiteó lo verificado', stop(), 'permite', 'cierre-front-commit-despues'],
  ['frontend: borró un archivo después de verificar', stop(), 'bloquea', 'cierre-front-archivo-borrado'],
];
