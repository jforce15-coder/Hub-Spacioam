/* Los caminos de alma/guia.html: cada página que guía es solo esto; la pieza que los mueve es una (js/paginas-guia.js).
   tipo: fotos (burbujas) · pild (una) · multi (varias) · num (cuántos) · vivo (lo que Alma ya ve de verdad: js/paginas-guia.js, VIVO).
   Decisión 239 (docs/decisiones/239-paginas-que-te-guian.md) */
const une = l => l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
const baja = t => t[0].toLowerCase() + t.slice(1);
/* El final de una página de captar: un correo ya escrito con lo que la persona eligió. Lo manda ella; aquí no se guarda ni se envía nada. */
const correo = (asunto, l) => ({ si: ['Escribirles', 'mailto:hola@spacioam.com?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(l.filter(Boolean).join('\n'))], copia: l.filter(Boolean).join('\n'), nota: 'Se abre tu correo con todo escrito. Lo mandas tú.' });

const CAMINOS = {
  gafas: {
    nombre: 'Unas gafas', foto: 'ciudad',
    pasos: [
      { id: 'uso', q: '¿Dónde las vas a usar más?', tipo: 'fotos', op: [['ciudad', 'De paseo'], ['surf', 'En el mar'], ['tren', 'De viaje'], ['taller', 'En el trabajo']] },
      { id: 'hace', q: '¿Dónde te ayudarían primero?', tipo: 'pild', op: ['En una foto', 'En una llamada', 'Con la música', 'Con una duda'] },
      { id: 'color', q: '¿Cuál se parece a ti?', foto: 'museo', tipo: 'fotos', grande: 1, op: [['negro', 'Negro'], ['caoba', 'Caoba']] },
      { id: 'extra', q: a => ({ 'En el mar': 'Para el mar, ¿qué más llevas?', 'De viaje': 'Para el viaje, ¿qué más llevas?', 'En el trabajo': 'Para el taller, ¿qué más llevas?' })[a.uso] || 'Para la calle, ¿qué más llevas?', tipo: 'multi', op: a => ({ 'En el mar': ['Un cordón', 'Una funda rígida', 'Un paño'], 'De viaje': ['Una funda rígida', 'Cristal claro para la noche', 'Un paño'], 'En el trabajo': ['Un cordón', 'Cristal claro', 'Un paño'] })[a.uso] || ['Una funda ligera', 'Cristal claro para la noche', 'Un paño'] },
      { id: 'grad', q: '¿Usas graduación?', tipo: 'pild', op: ['Sí', 'No', 'No estoy seguro'] },
    ],
    fin: a => ({
      q: `${a.color || 'Caoba'}, ${({ 'En el mar': 'para el mar', 'De viaje': 'para el viaje', 'En el trabajo': 'para el taller' })[a.uso] || 'para la calle'}.`,
      p: ((a.extra || []).length ? 'Con ' + une(a.extra.map(baja)) + '. ' : '') + (({ 'Sí': 'La montura se pide así y tu graduación la pone una óptica.', 'No': 'Se piden así, listas para usar.' })[a.grad] || 'Primero revisa tu vista. Mientras, mira cómo te quedan.'),
      si: ['Pruébatelas', 'wearables.html?m=' + (a.color === 'Negro' ? 'negro' : 'caoba')], foto: a.color === 'Negro' ? 'negro' : 'caoba',
    }),
  },
  estancia: {
    nombre: 'Una estancia', foto: 'patio',
    pasos: [
      { id: 'plan', q: '¿A qué vienes?', tipo: 'fotos', op: [['cabana', 'A descansar'], ['local', 'A trabajar'], ['mesa', 'A celebrar'], ['patio', 'A conocer']] },
      { id: 'son', q: '¿Cuántos vienen?', tipo: 'num', min: 1, max: 10, ini: 2 },
      { id: 'falta', q: '¿Qué no puede faltar?', foto: 'cafe', tipo: 'multi', op: ['Cocina', 'Parqueo', 'Escritorio', 'Lavadora', 'Balcón'] },
      { id: 'cuando', q: '¿Cuándo?', foto: 'tren', tipo: 'pild', op: ['Este fin de semana', 'El próximo mes', 'Todavía no sé'] },
    ],
    fin: a => ({
      q: a.son === 1 ? 'Un lugar para ti.' : `Un lugar para ${a.son}.`,
      p: `${a.plan}${(a.falta || []).length ? ', con ' + une(a.falta).toLowerCase() : ''}. ${a.cuando === 'Todavía no sé' ? 'La fecha la vemos juntos.' : a.cuando + '.'}`, foto: 'patio',
      ...correo('Busco una estancia', ['Hola. Busco una estancia.', '', 'Voy ' + baja(a.plan || 'a conocer') + '.', 'Somos ' + a.son + '.', (a.falta || []).length ? 'No puede faltar: ' + une(a.falta).toLowerCase() + '.' : '', 'Fecha: ' + baja(a.cuando || '') + '.', '', '¿Qué tienen libre?']),
    }),
  },
  socio: {
    nombre: 'Ser socio', foto: 'maqueta',
    pasos: [
      { id: 'tiene', q: '¿Qué tienes hoy?', tipo: 'fotos', op: [['estudio', 'Un apartamento'], ['patio', 'Una casa'], ['maqueta', 'Un proyecto'], ['museo', 'Una idea']] },
      { id: 'duda', q: '¿Qué te quita el sueño?', tipo: 'pild', op: ['Que lo cuiden', 'Los números', 'Mi tiempo', 'Los huéspedes'] },
      { id: 'como', q: '¿Cómo quieres seguir?', foto: 'mesa', tipo: 'pild', op: ['Con una llamada', 'Por correo'] },
    ],
    fin: a => ({
      q: ({ 'Los números': 'Empecemos por los números.', 'Mi tiempo': 'Empecemos por tu tiempo.', 'Los huéspedes': 'Empecemos por los huéspedes.' })[a.duda] || 'Empecemos por el cuidado.',
      p: `${a.tiene}. ${a.como === 'Con una llamada' ? 'Escribe a qué hora te queda bien hablar.' : 'Cuéntanos un poco más y seguimos por ahí.'}`, foto: 'maqueta',
      ...correo('Quiero ser socio', ['Hola. Me interesa ser socio de Spacio AM.', '', 'Tengo: ' + baja(a.tiene || '') + '.', 'Lo que más me preocupa: ' + baja(a.duda || '') + '.', a.como === 'Con una llamada' ? 'Me queda bien hablar a esta hora: ' : 'Prefiero seguir por correo.']),
    }),
  },
  /* El recorrido de Alma: los pasos dicen lo que hay de verdad en este teléfono y en el Hub, nunca un ejemplo */
  alma: {
    nombre: 'Conocer Alma', foto: 'estudio', vivo: 1,
    pasos: [
      { id: 'pesa', q: '¿Qué te quita más tiempo?', tipo: 'fotos', op: (a, e) => [['cafe', 'El correo'], ['zapatos', 'Las fotos'], ['taller', 'Los archivos']].slice(e.correos ? 0 : 1) },
      { id: 'correo', foto: 'cafe', tipo: 'vivo' }, { id: 'fotos', foto: 'bici', tipo: 'vivo' }, { id: 'archivos', foto: 'local', tipo: 'vivo' },
      { id: 'ritmo', q: '¿Cada cuánto los ordeno?', foto: 'tren', tipo: 'pild', op: (a, e) => ((e.ord || {}).ritmos || []).map(r => r.t), luego: 1 },
    ],
    orden: (a, e) => {
      const o = { 'El correo': ['correo', 'fotos', 'archivos'], 'Las fotos': ['fotos', 'archivos', 'correo'], 'Los archivos': ['archivos', 'fotos', 'correo'] }[a.pesa] || ['correo', 'fotos', 'archivos'];
      return o.filter(k => k !== 'correo' || e.correos).concat(e.ord && (e.ord.ritmos || []).length ? ['ritmo'] : []);
    },
    fin: (a, no, e) => {
      const f = VIVO.falta(e);
      return { q: f.length ? 'Ya podemos empezar.' : 'Ya te conozco mejor.', p: f.length ? `Me falta ver ${une(f)}. Cuando quieras, vuelves aquí y seguimos.` : 'Tengo lo que necesito para ayudarte.', si: ['Ir con Alma', 'inicio.html'], foto: 'escena' };
    },
  },
};
