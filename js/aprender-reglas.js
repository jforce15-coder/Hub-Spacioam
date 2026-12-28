/* Aprender · las reglas de la práctica (Decisión 229 (docs/decisiones/229-aprender-piano.md)): lógica pura, sin pantalla ni sonido.
   El Modo espera se detiene en la nota (o el acorde) hasta que esté bien; un error no avanza ni castiga; el tramo se repite; al final
   dice qué compás practicar. La prueba .github/aprender-reglas.js. */
if (typeof window === "undefined") globalThis.window = globalThis;
(function (A) {
  const EPS = 1e-6;
  /* Los toques que tocan a la vez (de las manos activas) entre los compases a y b */
  function grupos(c, manos, ini, fin) {
    const g = []; c.notas.forEach(n => { if (manos !== '2' && n.h !== manos || n.t < ini - EPS || n.t >= fin - EPS) return; let q = g[g.length - 1]; if (!q || Math.abs(q.t - n.t) > EPS) g.push(q = { t: n.t, b: n.b, notas: [], oidas: new Set(), cuando: {}, err: 0, espera: 0, ok: false }); q.notas.push(n); }); return g;
  }
  function Practica(c, o) {
    this.c = c; this.o = Object.assign({ manos: 'D', modo: 'espera', vel: .75, a: 0, b: c.compases, repetir: false }, o);
    this.ini = this.o.a * c.tiempos; this.fin = this.o.b * c.tiempos; this.vueltas = 0; this.compas = {}; this.reiniciar();
  }
  Practica.prototype.reiniciar = function () { this.grupos = grupos(this.c, this.o.manos, this.ini, this.fin); this.gi = 0; this.pos = this.ini - 2; this.hechas = new Set(); this.salta = null; this.termino = false; this.esperando = false; };
  Practica.prototype.objetivo = function () { return this.grupos[this.gi] || null; };
  Practica.prototype.nota = function (b) { return this.compas[b] || (this.compas[b] = { n: 0, err: 0, espera: 0, primera: 0 }); };
  /* Suena una nota. via 'mic': las del acorde pueden llegar una por una; con los dedos, juntas (o casi). Devuelve qué pasó:
     { bien, completo, grupo } · { mal, grupo } · null (no cuenta) */
  Practica.prototype.tocar = function (m, ahora, via, abajo) {
    const g = this.objetivo(); if (!g || this.termino) return null;
    if (this.o.modo === 'ritmo' && g.t - this.pos > .75) return null;
    if (!g.notas.some(n => n.m === m)) { g.err++; this.nota(g.b).err++; return { mal: true, grupo: g }; }
    g.oidas.add(m); g.cuando[m] = ahora;
    if (via !== 'mic') g.notas.forEach(n => { if (g.oidas.has(n.m) && !(abajo && abajo[n.m]) && ahora - g.cuando[n.m] > 1500) g.oidas.delete(n.m); });
    if (!g.notas.every(n => g.oidas.has(n.m))) return { bien: true, completo: false, grupo: g };
    this.completar(g); return { bien: true, completo: true, grupo: g };
  };
  Practica.prototype.completar = function (g) { const k = this.nota(g.b); g.ok = true; k.n++; k.espera += g.espera; if (!g.err && !g.pista) k.primera++; g.notas.forEach(n => this.hechas.add(n.i)); this.gi++; this.salta = g.t; this.esperando = false; };
  /* Pasa el tiempo (segundos). En Modo espera nunca cruza la nota que falta. Devuelve { vuelta } · { fin } · { pasada } · null */
  Practica.prototype.avanzar = function (dt) {
    if (this.termino) return null; const v = this.c.bpm / 60 * this.o.vel, g = this.objetivo(); let r = null;
    if (this.o.modo === 'ritmo') {
      this.pos += v * dt; if (g && this.pos > g.t + .5) { g.pasada = true; const k = this.nota(g.b); k.n++; k.err++; this.gi++; r = { pasada: g }; }
    } else {
      /* si tocó antes de que la nota llegara, la clase la alcanza: el ritmo lo pone la persona */
      if (this.salta != null) { this.pos += Math.max(v, (this.salta - this.pos) * 11 + v) * dt; if (this.pos >= this.salta) { this.salta = null; } } else this.pos += v * dt;
      if (g && this.pos >= g.t) { this.pos = g.t; this.esperando = true; g.espera += dt; } else this.esperando = false;
    }
    if (!this.objetivo()) { const u = this.grupos[this.grupos.length - 1], fin = Math.min(this.fin, u ? u.t + Math.max(.5, Math.min(1.5, u.notas[0].d)) : this.fin);
      if (this.pos >= fin) { if (this.o.repetir) { const n = this.vueltas + 1; this.reiniciar(); this.vueltas = n; return { vuelta: n }; } this.termino = true; return { fin: true }; } }
    return r;
  };
  /* La segunda pantalla copia por dónde va la primera */
  Practica.prototype.ir = function (gi, pos, vueltas, oidas) { if (gi < this.gi || vueltas !== this.vueltas) this.reiniciar(); this.vueltas = vueltas || 0; for (let i = 0; i < gi && i < this.grupos.length; i++) { const g = this.grupos[i]; if (!g.ok) { g.ok = true; g.notas.forEach(n => this.hechas.add(n.i)); } } this.gi = Math.min(gi, this.grupos.length); this.pos = pos; this.salta = null; const g = this.objetivo(); if (g) g.oidas = new Set(oidas || []); };
  /* Qué compás practicar: los errores pesan más; esperar mucho también cuenta (los primeros 2 s por toque no) */
  Practica.prototype.resumen = function () {
    const ks = Object.keys(this.compas).map(Number).sort((a, b) => a - b); let peor = null, max = .9, n = 0, primera = 0;
    ks.forEach(b => { const k = this.compas[b], p = (k.err * 1.5 + Math.max(0, k.espera - 2 * k.n) * .5) / Math.max(1, Math.sqrt(k.n / 3)); k.peso = p; n += k.n; primera += k.primera; if (p > max) { max = p; peor = b; } });
    return { peor, a: peor == null ? 0 : Math.max(0, peor - 1), b: peor == null ? 0 : Math.min(this.c.compases, peor + 2), toques: n, primera, compas: this.compas };
  };
  /* El teclado que cubre [lo, hi] en teclas blancas completas y con al menos `min` blancas */
  function ventana(lo, hi, min) { const N = A.negra; if (N(lo)) lo--; if (N(hi)) hi++; let i = 0; while (A.blancas(lo, hi) < min && i++ < 40) { if (i % 2) { hi++; if (N(hi)) hi++; } else { lo--; if (N(lo)) lo--; } } return [Math.max(21, lo), Math.min(108, hi)]; }
  /* Los pianos conocidos, por su tecla más grave y más aguda. Cualquier otro sirve igual: se anota tal cual. */
  const PIANOS = [[88, 21, 108], [76, 28, 103], [73, 28, 100], [61, 36, 96], [49, 36, 84], [44, 41, 84], [37, 48, 84], [32, 53, 84]];
  function piano(lo, hi) { const p = PIANOS.find(q => q[1] === lo && q[2] === hi); return { teclas: hi - lo + 1, conocido: !!p }; }
  /* Las notas de la canción que ese piano no tiene */
  function faltan(c, manos, lo, hi) { return [...new Set(c.notas.filter(n => (manos === '2' || n.h === manos) && (n.m < lo || n.m > hi)).map(n => n.m))]; }
  Object.assign(A, { Practica, grupos, ventana, PIANOS, piano, faltan });
})(window.Aprender = window.Aprender || {});
