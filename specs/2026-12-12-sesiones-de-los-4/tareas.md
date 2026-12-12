# Tareas: sesiones-de-los-4
- [x] R1 · T1 [H1] Una pestaña de agente manejada desde el Hub: pasos de lista cerrada, cola por rol, latido de la app, resultado que despierta al agente (sesiones.js, cuatrolanzar.js, SesionAgente.swift, SesionesReglas.swift) · prueba: .github/sesiones.js y Pruebas/Sesiones · Cómo probarlo: 1. Abre la app y pide al robot sesiones_probar con rol navegador, accion abrir y una url https de prueba. Debería, en unos segundos, sesiones_estado decir en «ultimos» que corrió con ok. 2. Pide sesiones_probar con accion abrir y url javascript:alert(1). Debería negarse.
- [x] R1 · T2 [H2] Cuatro pestañas con sesiones separadas (WKWebsiteDataStore por rol; «Borrar la sesión» en la pantalla completa).
- [x] R1 · T3 [H5 H6] Turno de trabajo iPad > iPhone en un paso seguro (sesTurno_, latido con seguro y bandeja) · prueba: robot sesiones_seco.
- [x] R1 · T4 [H3 H6] Pantalla privada «Te toca a ti» con aviso y «Listo» (op listo).
- [x] R1 · T7 [H8] Bandeja del aparato (descargar, bandeja, adjuntar) y pedir_permiso con el «Sí» de Juan.
- [x] R2 · T5 [H4] La vista: iPad mosaico 2 × 2, iPhone tarjetas tipo selector de apps, historial de 5 por agente y su color (banco en Alma › Pruebas antes).
- [ ] R3 · T8 [H9] El respaldo en Safari igual que la app: página «Los 4 en Safari» con la misma vista, aparato «safari» en el turno (solo si ninguna app late), una pestaña de Safari por agente con el userscript del Departamento de Navegación y los mismos pasos (bajar y adjuntar incluidos) · prueba: .github/sesiones.js (turno con safari) · Cómo probarlo: con la app cerrada, abre alma/los4.html en Safari y toca la tarjeta del Navegador; debería abrirse su pestaña y correr el paso de prueba de sesiones_probar.
- [ ] T6 [H7] Lo del teléfono: web, API o Atajos (después).
- [ ] Push «Abre Alma para que los 4 sigan» con la app cerrada en los dos aparatos (niebla 2; después).
