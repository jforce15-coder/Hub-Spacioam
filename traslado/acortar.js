/* Acortar lo que se sube del Hub a Apps Script, sin cambiar lo que hace (22-dic-2026).
   Decisión 021 (docs/decisiones/021-codigo-compactado.md).
   Lo usa compactar.js antes de quitar comentarios y espacios. Se decide con el árbol de acorn y los ámbitos de cada
   variable, nunca buscando texto:
     1. Los nombres que solo viven dentro de una función («respuesta» sube como «a»). Nunca cambia un nombre global
        (activadores, robot, google.script.run y los textos llaman por nombre), una propiedad, un texto, el nombre de una
        función ni el de una variable que recibe una función sin nombre: salen en new Error().stack, y funcionIA_ lo lee para
        saber qué tarea gastó.
     2. Una función sin nombre que recibe un método de lista o de texto (METODOS_: map, filter, sort…) sube como flecha:
        «function(x){return x.id}» → «x=>x.id», solo si adentro no dice this, arguments, super ni new.target. Ninguna otra: el que la
        recibe podría usarla con new o con su prototype, y una flecha no tiene.
     3. «true» y «false» suben «!0» y «!1», y se va el «;» que el idioma ya pone solo (antes de «}» o de una línea nueva que
        empieza con una palabra).
   Una función con algo que no se puede seguir con certeza (eval, with, una clase, un parámetro con valor por defecto, una
   función declarada dentro de un bloque, un «var» que pisa el nombre de un catch) sube con sus nombres.
   Se revisa solo (mismoPrograma_): el árbol de antes y el de después tienen que ser iguales nodo por nodo, línea por línea, y
   cada nombre tiene que apuntar a la misma variable. Si no cuadra, compactar.js sube ese archivo sin acortar.
   No sirve para un proyecto que lea el texto de sus funciones (fn.toString()): .github/tamano-apps-script.js revisa que el
   Hub no lo haga. Solo se usa donde proyectos.json dice "acortar": true. */

const FUNCION_ = { FunctionDeclaration: 1, FunctionExpression: 1, ArrowFunctionExpression: 1 };
const NO_ = new Set(('arguments eval undefined NaN Infinity break case catch class const continue debugger default delete do else enum export ' +
  'extends false finally for function if implements import in instanceof interface let new null package private protected ' +
  'public return static super switch this throw true try typeof var void while with yield async await of get set as').split(' '));

/* Recorre un programa y une cada Identifier que nombra una variable con su dueña (null = global o no declarada). */
function ligar_(ast) {
  const usos = new Map(), ambitos = [], raros = new Set();   // raros: funciones de primer nivel que no se tocan
  let primera = null;
  const raro = () => { if (primera) raros.add(primera); };
  function ambito(padre, esFuncion) {
    const a = { padre, esFuncion, vars: new Map(), hijos: [], refs: [], primera };
    ambitos.push(a); if (padre) padre.hijos.push(a);
    return a;
  }
  function declarar(a, nombre, fija, esFuncion) {
    if (!a) return;
    let v = a.vars.get(nombre);
    if (!v) { v = { nombre, ambito: a, fija: false, usos: [] }; a.vars.set(nombre, v); }
    if (fija) v.fija = true;
    if (esFuncion) v.esFuncion = true;
  }
  function delPatron(p, ver) {   // los nombres que declara un patrón
    if (!p) return;
    if (p.type === 'Identifier') ver(p);
    else if (p.type === 'ObjectPattern') p.properties.forEach(x => delPatron(x.type === 'RestElement' ? x.argument : x.value, ver));
    else if (p.type === 'ArrayPattern') p.elements.forEach(x => delPatron(x, ver));
    else if (p.type === 'AssignmentPattern') delPatron(p.left, ver);
    else if (p.type === 'RestElement') delPatron(p.argument, ver);
  }
  const funcionDe = a => { while (a && !a.esFuncion) a = a.padre; return a; };
  /* La función sin nombre puede venir de «c ? a : function…», «a || function…» o «(x, function…)», o de una lista: V8
     también le pone el nombre. */
  const daAnonima = n => !!n && (anonima(n) || (n.type === 'ConditionalExpression' && (daAnonima(n.consequent) || daAnonima(n.alternate))) ||
    (n.type === 'LogicalExpression' && (daAnonima(n.left) || daAnonima(n.right))) || (n.type === 'SequenceExpression' && daAnonima(n.expressions[n.expressions.length - 1])) ||
    (n.type === 'AssignmentExpression' && daAnonima(n.right)) || (n.type === 'ArrayExpression' && n.elements.some(daAnonima)) ||
    (n.type === 'ObjectExpression' && n.properties.some(p => p.value && !anonima(p.value) && daAnonima(p.value))));
  const anonima = n => !!n && ((FUNCION_[n.type] && !n.id) || (n.type === 'ClassExpression' && !n.id));

  /* 1ª pasada de cada bloque: lo que declara, antes de leer sus usos (var y función suben al inicio). */
  function declararLexicas(cuerpo, a, enFuncion) {
    cuerpo.forEach(s => {
      if (s.type === 'VariableDeclaration' && s.kind !== 'var') s.declarations.forEach(d => delPatron(d.id, i => declarar(a, i.name)));
      else if (s.type === 'ClassDeclaration') { declarar(a, s.id.name, true); }
      else if (s.type === 'FunctionDeclaration') { declarar(a, s.id.name, true, true); if (!enFuncion) raro(); }
    });
  }
  function declararVars(n, a) {   // los «var» de una función, sin entrar a las de adentro
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => declararVars(x, a)); return; }
    if (typeof n.type !== 'string' || FUNCION_[n.type]) return;
    if (n.type === 'VariableDeclaration' && n.kind === 'var') n.declarations.forEach(d => delPatron(d.id, i => declarar(a, i.name)));
    for (const k in n) if (k !== 'loc' && n[k] && typeof n[k] === 'object') declararVars(n[k], a);
  }
  function usar(id, a) { a.refs.push(id); usos.set(id, null); id._ambito = a; }

  function funcion(n, a) {
    let f = a;
    if (n.type === 'FunctionExpression' && n.id) { f = ambito(a, false); declarar(f, n.id.name, true, true); usar(n.id, f); }
    f = ambito(f, true);
    n.params.forEach(p => { if (/"AssignmentPattern"/.test(p.type === 'Identifier' ? '' : JSON.stringify(p))) raro(); delPatron(p, i => declarar(f, i.name)); });
    if (n.body.type === 'BlockStatement') { declararVars(n.body.body, f); declararLexicas(n.body.body, f, true); }
    n.params.forEach(p => ver(p, f));
    if (n.body.type === 'BlockStatement') n.body.body.forEach(s => ver(s, f)); else ver(n.body, f);
  }
  function fijarSiFuncion(id, valor, a) {   // «var f = function () {}»: f es el nombre que se ve en el stack
    if (!daAnonima(valor)) return;   // en «o.f = function () {}» el stack dice «o.f»: tampoco cambia «o»
    const destino = id; while (id && id.type === 'MemberExpression') id = id.object;
    if (id && id.type === 'Identifier') a.refs.push({ fijar: id.name, esFuncion: id === destino && anonima(valor) });
  }
  function ver(n, a) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => ver(x, a)); return; }
    switch (n.type) {
      case 'Identifier': usar(n, a); return;
      case 'FunctionDeclaration': usar(n.id, a); funcion(n, a); return;
      case 'FunctionExpression': case 'ArrowFunctionExpression': funcion(n, a); return;
      case 'MemberExpression': ver(n.object, a); if (n.computed) ver(n.property, a); return;
      case 'Property': if (n.computed) ver(n.key, a); ver(n.value, a); return;
      case 'LabeledStatement': ver(n.body, a); return;
      case 'BreakStatement': case 'ContinueStatement': return;
      case 'MetaProperty': return;
      case 'WithStatement': raro(); break;
      case 'ClassDeclaration': case 'ClassExpression': raro(); break;
      case 'MethodDefinition': case 'PropertyDefinition': if (n.computed) ver(n.key, a); ver(n.value, a); return;
      case 'CallExpression': if (n.callee.type === 'Identifier' && n.callee.name === 'eval') raro(); break;
      case 'AssignmentExpression': fijarSiFuncion(n.left, n.right, a); break;
      case 'AssignmentPattern': fijarSiFuncion(n.left, n.right, a); break;
      case 'VariableDeclarator': fijarSiFuncion(n.id, n.init, a); break;
      case 'VariableDeclaration':
        if (n.kind === 'var') n.declarations.forEach(d => delPatron(d.id, i => {
          for (let x = a; x && !x.esFuncion; x = x.padre) if (x.vars.has(i.name)) raro();
        }));
        break;
      case 'BlockStatement': { const b = ambito(a, false); declararLexicas(n.body, b); n.body.forEach(s => ver(s, b)); return; }
      case 'StaticBlock': raro(); break;
      case 'SwitchStatement': {
        ver(n.discriminant, a);
        const b = ambito(a, false); n.cases.forEach(c => declararLexicas(c.consequent, b)); n.cases.forEach(c => { ver(c.test, b); ver(c.consequent, b); });
        return;
      }
      case 'ForStatement': case 'ForInStatement': case 'ForOfStatement': {
        const b = ambito(a, false), d = n.type === 'ForStatement' ? n.init : n.left;
        if (d && d.type === 'VariableDeclaration') declararLexicas([d], b);
        ['init', 'left', 'test', 'update', 'right', 'body'].forEach(k => ver(n[k], b));
        return;
      }
      case 'CatchClause': {
        const b = ambito(a, false); delPatron(n.param, i => declarar(b, i.name));
        ver(n.param, b); ver(n.body, b);
        return;
      }
    }
    for (const k in n) if (k !== 'loc' && k !== '_ambito' && n[k] && typeof n[k] === 'object') ver(n[k], a);
  }

  /* Primer nivel: todo es global (nunca se toca). Cada función de ahí es la unidad que se deja entera si es rara. */
  const global = ambito(null, true);
  ast.body.forEach(s => { primera = s; ver(s, global); });

  ambitos.forEach(a => a.refs.forEach(r => {
    let x = a; const nombre = r.fijar || r.name;
    while (x && !x.vars.has(nombre)) x = x.padre;
    const v = x ? x.vars.get(nombre) : null;
    if (r.fijar) { if (v) { v.fija = true; if (r.esFuncion) v.esFuncion = true; } } else { usos.set(r, v); if (v) v.usos.push(r); }
  }));
  return { usos, ambitos, raros, global };
}

const LETRAS_ = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ$_', CIFRAS_ = LETRAS_ + '0123456789';
const CORTOS_ = (() => { const l = LETRAS_.split(''); for (const x of LETRAS_) for (const y of CIFRAS_) if (!NO_.has(x + y)) l.push(x + y); return l; })();
const pesa_ = s => Buffer.byteLength(s, 'utf8');

/* Le da a cada variable de adentro su nombre corto (v.nuevo). */
function nombrar_({ usos, ambitos, raros, global }) {
  const final = v => v.nuevo || v.nombre;
  /* de adentro hacia afuera: qué usa cada ámbito que viene de más afuera y qué nombres quedan fijos adentro */
  for (let i = ambitos.length - 1; i >= 0; i--) {
    const a = ambitos[i];
    a.fijos = new Set(); a.libres = new Set(); a.deFuera = new Set();
    const usa = (v, nombre) => { if (!v) a.libres.add(nombre); else if (v.ambito !== a) a.deFuera.add(v); };
    a.refs.forEach(r => { if (!r.fijar) usa(usos.get(r), r.name); });
    a.hijos.forEach(h => { h.fijos.forEach(x => a.fijos.add(x)); h.libres.forEach(x => a.libres.add(x)); h.deFuera.forEach(v => usa(v)); });
    a.vars.forEach(v => { if (a === global || raros.has(a.primera) || v.fija || pesa_(v.nombre) < 2) { v.fija = true; a.fijos.add(v.nombre); } });
  }
  ambitos.forEach(a => {   // de afuera hacia adentro
    const no = new Set([...a.fijos, ...a.libres]); a.deFuera.forEach(v => no.add(final(v)));
    const mias = [...a.vars.values()].filter(v => !v.fija).sort((x, y) => y.usos.length - x.usos.length);
    let i = 0;
    const dar = v => { while (i < CORTOS_.length && no.has(CORTOS_[i])) i++; if (i >= CORTOS_.length) throw new Error('se acabaron los nombres cortos'); v.nuevo = CORTOS_[i++]; };
    while (mias.length) {   // primero los de una letra, para los más usados
      while (i < LETRAS_.length && no.has(CORTOS_[i])) i++;
      if (i >= LETRAS_.length) break;
      dar(mias.shift());
    }
    const dos = mias.filter(v => pesa_(v.nombre) <= 2 && !no.has(v.nombre));   // ya no ganan nada: se quedan como están
    dos.forEach(v => { no.add(v.nombre); });
    mias.filter(v => !dos.includes(v)).forEach(dar);
  });
}

/* Recorre el árbol diciendo de quién es hijo cada nodo. */
function recorrer_(n, padre, llave, ver) {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { n.forEach(x => recorrer_(x, padre, llave, ver)); return; }
  if (typeof n.type !== 'string') return;
  ver(n, padre, llave);
  for (const k in n) if (k !== 'loc' && k !== '_ambito' && n[k] && typeof n[k] === 'object') recorrer_(n[k], n, k, ver);
}

/* Los métodos que solo llaman a la función que reciben: nunca le hacen new ni miran su prototype. Lista cerrada. */
const METODOS_ = new Set(['map', 'filter', 'forEach', 'some', 'every', 'sort', 'reduce', 'replace', 'find', 'findIndex']);
const aMetodo_ = n => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && METODOS_.has(n.callee.property.name);

/* ¿Esta función puede ser flecha? Solo un argumento de METODOS_, sin nombre, que no mira this ni arguments, con parámetros simples. */
function flechable_(n, padre, llave, src) {
  return n.type === 'FunctionExpression' && !n.id && !n.async && !n.generator && llave === 'arguments' && aMetodo_(padre) &&
    n.params.every((p, i) => p.type === 'Identifier' && n.params.findIndex(q => q.name === p.name) === i) &&
    !/\b(?:this|arguments|eval|super|new\s*\.\s*target)\b/.test(src.slice(n.start, n.end));
}
const soloDevuelve_ = n => n.body.body.length === 1 && n.body.body[0].type === 'ReturnStatement' && !!n.body.body[0].argument;
const TERMINA_ = { VariableDeclaration: 1, ExpressionStatement: 1, ReturnStatement: 1, ThrowStatement: 1, BreakStatement: 1, ContinueStatement: 1, DoWhileStatement: 1 };

/* Dónde se lee el texto de una función (daría los nombres cortos): f.toString(), String(f), f + '' y `${f}`. Devuelve las líneas. */
function leenTexto_(ast, usos, globales) {
  const out = [], es = n => n && n.type === 'Identifier' && (usos.get(n) ? !!usos.get(n).esFuncion : usos.has(n) && globales.has(n.name));
  const fn = n => es(n) || (!!n && !!FUNCION_[n.type]);
  recorrer_(ast, null, '', n => {
    const c = n.type === 'CallExpression' ? n.callee : null;
    if ((c && c.type === 'MemberExpression' && !c.computed && c.property.name === 'toString' && fn(c.object)) ||
      (c && c.type === 'Identifier' && c.name === 'String' && fn(n.arguments[0])) ||
      (n.type === 'BinaryExpression' && n.operator === '+' && (fn(n.left) || fn(n.right))) ||
      (n.type === 'AssignmentExpression' && n.operator === '+=' && fn(n.right)) ||
      (n.type === 'TemplateLiteral' && n.expressions.some(fn)) ||
      (n.type === 'MemberExpression' && !n.computed && n.property.name === 'toString' && n.object.type === 'MemberExpression' &&
        n.object.object.type === 'Identifier' && n.object.object.name === 'Function')) out.push(n.loc.start.line);
  });
  return out;
}

/* leer(src, piezas) → el árbol de acorn, y en piezas sus tokens. Devuelve el código acortado.
   op.globales: los nombres de función de todo el proyecto; op.lee (lista) recibe las líneas donde se lee el texto de una. */
function acortar(leer, src, op) {
  const toks = [], ast = leer(src, toks), lig = ligar_(ast), flechas = new Set();
  if (op && op.lee) op.lee.push(...leenTexto_(ast, lig.usos, op.globales || new Set()));
  nombrar_(lig);
  const en = new Map(), hasta = new Map(); toks.forEach((t, i) => { en.set(t.start, i); if (t.end > t.start) hasta.set(t.end, i); });
  const txt = toks.map(t => src.slice(t.start, t.end)), pre = {}, nuevo = {}, post = {};
  const linea = i => toks[i].loc.start.line, atajos = new Set();
  recorrer_(ast, null, '', (n, padre, llave) => {
    if (n.type === 'Property' && n.shorthand) atajos.add(n.value.type === 'AssignmentPattern' ? n.value.left : n.value);   // { x } es { x: x }
    else if (n.type === 'Literal' && typeof n.value === 'boolean') {
      if (!(padre.type === 'MemberExpression' && llave === 'object') && !(padre.type === 'BinaryExpression' && padre.operator === '**') &&
        llave !== 'key' && llave !== 'callee' && llave !== 'tag') nuevo[en.get(n.start)] = n.value ? '!0' : '!1';
    } else if (TERMINA_[n.type] && !(n.type === 'VariableDeclaration' && /^For/.test(padre.type) && llave !== 'body')) {
      const i = hasta.get(n.end), s = toks[i + 1];
      if (txt[i] === ';' && s && (txt[i + 1] === '}' ||
        (linea(i + 1) > linea(i) && /^[A-Za-z_$]/.test(txt[i + 1]) && !/^(?:in|instanceof)$/.test(txt[i + 1])))) nuevo[i] = '';
    } else if (flechable_(n, padre, llave, src)) {
      const f = en.get(n.start), abre = f + 1, llaveA = en.get(n.body.start), cierra = llaveA - 1, fin = hasta.get(n.end);
      if (linea(f) !== linea(llaveA)) return;
      flechas.add(n); nuevo[f] = '';
      if (n.params.length === 1) nuevo[abre] = '';
      nuevo[cierra] = (n.params.length === 1 ? '' : ')') + '=>';
      if (!soloDevuelve_(n)) return;
      const ult = txt[fin - 1] === ';' ? fin - 2 : fin - 1, arg = llaveA + 2;
      [llaveA, llaveA + 1, fin, ult + 1].forEach(i => { nuevo[i] = ''; });
      if (txt[arg] === '{' || n.body.body[0].argument.type === 'SequenceExpression') { pre[arg] = '('; post[ult] = ')'; }
    }
  });
  lig.usos.forEach((v, id) => { if (v && v.nuevo) nuevo[en.get(id.start)] = (atajos.has(id) ? id.name + ':' : '') + v.nuevo; });
  let out = '', fin = 0;
  toks.forEach((t, i) => { out += src.slice(fin, t.start) + (pre[i] || '') + (i in nuevo ? nuevo[i] : txt[i]) + (post[i] || ''); fin = t.end; });
  out += src.slice(fin);
  mismoPrograma_(ast, lig.usos, flechas, leer(out));
  return out;
}

/* ¿Es el mismo programa? Mismo árbol, cada cosa en su misma línea y cada nombre apunta a la misma variable. Solo se
   acepta de distinto: el nombre de una variable de adentro, !0 y !1 por true y false, y la flecha de las que estaban en «flechas». */
function mismoPrograma_(a, usosA, flechas, b) {
  const usosB = ligar_(b).usos, pareja = new Map(), vuelta = new Map();
  const mal = (n, m) => { throw new Error('no es el mismo programa (línea ' + ((n && n.loc && n.loc.start.line) || '?') + ': ' + m + ')'); };
  (function comparar(x, y, padre) {
    if (Array.isArray(x)) { if (!Array.isArray(y) || x.length !== y.length) mal(padre, 'lista'); x.forEach((v, i) => comparar(v, y[i], padre)); return; }
    if (x === null || typeof x !== 'object' || x instanceof RegExp) { if (String(x) !== String(y) || typeof x !== typeof y) mal(padre, 'valor'); return; }
    if (!y) mal(x, 'nodo');
    if (x.loc && x.loc.start.line !== y.loc.start.line) mal(x, 'línea');
    if (x.type === 'Literal' && typeof x.value === 'boolean' && y.type === 'UnaryExpression') {
      if (y.operator !== '!' || y.argument.type !== 'Literal' || y.argument.value !== (x.value ? 0 : 1)) mal(x, 'sí o no');
      return;
    }
    if (flechas.has(x) && y.type === 'ArrowFunctionExpression' && !y.async) {
      if (!padre || !aMetodo_(padre) || !padre.arguments.includes(x)) mal(x, 'flecha fuera de la lista');
      comparar(x.params, y.params, x);
      if (y.expression) { if (!soloDevuelve_(x)) mal(x, 'flecha'); comparar(x.body.body[0].argument, y.body, x); } else comparar(x.body, y.body, x);
      return;
    }
    if (x.type !== y.type) mal(x, 'nodo');
    if (x.type === 'Identifier' && usosA.has(x) !== usosB.has(y)) mal(x, 'uso');
    if (x.type === 'Identifier' && usosA.has(x)) {
      const v = usosA.get(x), w = usosB.get(y);
      if (!v || !w) { if (v || w || x.name !== y.name) mal(x, x.name); return; }
      if (!pareja.has(v) && !vuelta.has(w)) { pareja.set(v, w); vuelta.set(w, v); }
      if (pareja.get(v) !== w || vuelta.get(w) !== v) mal(x, x.name);
      if (!v.ambito.padre && x.name !== y.name) mal(x, x.name);
      return;
    }
    const llaves = Object.keys(x).filter(k => !/^(start|end|loc|shorthand|_ambito)$/.test(k));
    llaves.forEach(k => comparar(x[k], y[k], x));
  })(a, b, null);
}

module.exports = { acortar, ligar_, mismoPrograma_ };
