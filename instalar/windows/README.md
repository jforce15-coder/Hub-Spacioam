# Alma en tu Windows

Le escribes a Alma en su chat «en mi Windows, abre el Bloc de notas y escribe hola». Primero te dice cómo lo haría, sin tocar nada; si le
contestas «sí, hazlo», mueve el mouse y el teclado y te cuenta cómo quedó. Decisión 214 (docs/decisiones/214-alma-usa-tu-computadora.md).

**Qué necesitas:** Windows 10 u 11 de 64 bits (Intel o AMD), una llave de Anthropic (se paga por uso) y 10 minutos.

## Instalar

1. Menú Inicio, escribe **PowerShell** y ábrelo normal (sin «Ejecutar como administrador»).
2. Pega esta línea y pulsa Enter:
   ```powershell
   irm https://raw.githubusercontent.com/jforce15-coder/Hub-Spacioam/main/instalar/windows/instalar.ps1 -OutFile $env:TEMP\alma.ps1; powershell -ExecutionPolicy Bypass -File $env:TEMP\alma.ps1
   ```
   *Deberías ver* «OK La veo» después de instalar Python 3.12 (si no lo tienes) y los programas.
3. Pega tu llave de Anthropic cuando la pida (no se ve al pegarla).
4. Se abre Alma en tu navegador: Ajustes › Llaves › **Tu Windows**, pega (Ctrl+V) y guarda. La llave ya está copiada. Vuelve y pulsa Enter.
   *Deberías ver* «OK Corriendo».
5. En la app de Alma: Ajustes › Diagnóstico › enciende **Computadora conectada**. Viene apagada; tarda hasta 5 minutos en enterarse.
6. Escríbele a Alma: «en mi Windows, abre el Bloc de notas y escribe hola». *Deberías ver* el plan y «¿Lo hago en tu computadora?».

Actualizar es correr la misma línea. Para ver si está bien o quitarla, la misma línea con `-Estado` o `-Quitar` al final.

## Pararla

El botón **Parar** (arriba, mientras trabaja), la tecla **Esc**, mover el mouse, o escribirle «para» a Alma. Apagar **Computadora conectada** la detiene del todo.

## Lo que hace y lo que no

- Nada se toca sin un plan antes y tu «sí» a ese plan. El sí vale una vez.
- Antes de tocar algo que envía, paga, compra, borra, publica o acepta, o que no alcanza a leer, te pregunta en esa pantalla. Sin respuesta en 60 segundos, es no.
- Nunca escribe contraseñas, tarjetas ni llaves; no abre consolas, el registro de Windows ni tu programa de contraseñas.
- No corre como administrador y no abre puertos: tu computadora le pregunta al Hub, nadie entra a ella.
- **Tus fotos de pantalla van a Claude (Anthropic)** mientras hace una tarea: cierra antes lo que no quieras que vea. Aquí no se guardan.
- Necesita la sesión abierta y sin bloquear, y usa solo la pantalla principal.
- Las reglas leen el nombre de cada botón: una página puede ponerle un nombre engañoso. No la dejes sola con el banco abierto.
