"""Las dos ventanas que Alma muestra en Windows (tkinter, que viene con Python). Corre en su propio proceso.
Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

    ventana.py parar    una franja arriba: «Alma está usando esta computadora · Parar». Termina cuando se toca Parar.
    ventana.py si       lee de la entrada qué va a hacer y pregunta. Sale con 10 solo si se toca «Sí»; a los 60 s, es no.
"""
import ctypes
import sys
import tkinter as tk

SI, ESPERA = 10, 60
FONDO, TEXTO, LETRA = "#1f2321", "#f4f1ea", "Segoe UI"


def boton(padre, texto, hacer, fuerte):
    return tk.Button(padre, text=texto, command=hacer, font=(LETRA, 11, "bold" if fuerte else "normal"), relief="flat", padx=18, pady=6,
                     bg=TEXTO if fuerte else "#3a403d", fg=FONDO if fuerte else TEXTO, activebackground="#ffffff", cursor="hand2")


def parar():
    r = tk.Tk()
    r.withdraw()
    r.title("Alma")
    r.overrideredirect(True)
    r.configure(bg=FONDO)
    tk.Label(r, text="Alma está usando esta computadora", font=(LETRA, 11), bg=FONDO, fg=TEXTO, padx=14).pack(side="left")
    boton(r, "Parar", r.destroy, True).pack(side="left", padx=8, pady=8)
    r.update_idletasks()
    r.geometry("+%d+6" % ((r.winfo_screenwidth() - r.winfo_reqwidth()) // 2))
    if sys.platform == "win32":       # que no le quite el teclado a la ventana donde se está escribiendo
        u = ctypes.windll.user32
        h = u.GetParent(r.winfo_id()) or r.winfo_id()
        u.SetWindowLongW(h, -20, u.GetWindowLongW(h, -20) | 0x08000000 | 0x80)
    r.deiconify()
    r.attributes("-topmost", True)
    r.mainloop()
    return 0


def preguntar():
    que = " ".join(sys.stdin.buffer.read().decode("utf-8", "replace").split())[:240]
    r, res = tk.Tk(), {"v": 0}
    r.title("Alma pregunta")
    r.configure(bg=FONDO, padx=24, pady=18)
    r.resizable(False, False)
    r.attributes("-topmost", True)

    def cerrar(v):
        res["v"] = v
        r.destroy()
    tk.Label(r, text="¿Dejo que Alma haga esto?", font=(LETRA, 14, "bold"), bg=FONDO, fg=TEXTO).pack(anchor="w")
    tk.Label(r, text=que[:1].upper() + que[1:], font=(LETRA, 12), bg=FONDO, fg=TEXTO, wraplength=440, justify="left").pack(anchor="w", pady=(8, 4))
    cuenta = tk.Label(r, font=(LETRA, 10), bg=FONDO, fg="#b9beb9")
    cuenta.pack(anchor="w", pady=(0, 12))
    f = tk.Frame(r, bg=FONDO)
    f.pack(anchor="e")
    boton(f, "Sí", lambda: cerrar(SI), False).pack(side="right", padx=(8, 0))
    no = boton(f, "No", lambda: cerrar(0), True)
    no.pack(side="right")
    no.focus_set()                    # Enter o espacio sin mirar es «No»
    r.protocol("WM_DELETE_WINDOW", lambda: cerrar(0))

    def reloj(q):
        if q <= 0:
            cerrar(0)
            return
        cuenta.configure(text="Sin respuesta en %d segundos, es no." % q)
        r.after(1000, reloj, q - 1)
    reloj(int(sys.argv[2]) if len(sys.argv) > 2 else ESPERA)
    r.mainloop()
    return res["v"]


if __name__ == "__main__":
    sys.exit(parar() if sys.argv[1:2] == ["parar"] else preguntar())
