// Casos del hook de cierre (verificacion-pendiente.mjs): [nombre, evento, espera, escenario].
// Cada escenario es un repo git temporal con backend/src/a.ts modificado; correr.mjs lo arma.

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
];
