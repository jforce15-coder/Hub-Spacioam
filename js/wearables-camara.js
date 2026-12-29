// Wearables de Alma (alma/wearables.html, Decisión 236 (docs/decisiones/236-wearables.md)).
// Quién tiene la cámara: cada apertura lleva su turno. Si se cierra o se esconde la página en cualquier espera, lo que llegue tarde se suelta.
const corta = () => Object.assign(new Error('cerrada'), {name: 'AbortError'});
const suelta = f => { for (const t of f.getTracks()) t.stop(); };

export function camara(pedir, oculta) {
  let turno = 0, flujo = null, corte = null;
  return {
    get viva() { return !!flujo; },
    cierra() { turno++; if (corte) corte(corta()); corte = null; if (flujo) suelta(flujo); flujo = null; },
    // Primero se prepara todo lo que baja; la cámara se pide al final. mostrar(flujo) la pone en pantalla.
    async abre(preparar, mostrar, tope = 60000) {
      this.cierra(); const mio = turno, mia = () => mio === turno && !oculta(); let reloj;
      try { await Promise.race([preparar(), new Promise((_, mal) => { corte = mal; reloj = setTimeout(() => mal(Object.assign(new Error('tardó mucho'), {name: 'TimeoutError'})), tope); })]); } finally { clearTimeout(reloj); if (mio === turno) corte = null; }
      if (!mia()) throw corta();
      const f = await pedir(); if (!mia()) { suelta(f); throw corta(); }
      flujo = f; try { await mostrar(f); } catch (x) { if (mio === turno) this.cierra(); throw x; }
      if (!mia()) { if (mio === turno) this.cierra(); throw corta(); }
    }
  };
}
