---
name: mercadeo
description: Úsalo para todo lo de mercadeo de Spacio AM, Alma, Jam Studio y las marcas que nazcan - estudio de mercado, competencia, posicionamiento, el nombre de una app, SEO y SEO para IA, la ficha de App Store (aso), textos de venta, lanzamiento, precios, redes sociales, anuncios, correos - y para armar el brief de marca ANTES de diseñar un logo o un ícono. Abre la guía que toca de la biblioteca Marketing Skills (Corey Haines, MIT) y lee primero el contexto de la marca en .agents/brands/.
---

# Mercadeo

La entrada única a la biblioteca **Marketing Skills** de Corey Haines (MIT; `biblioteca/`, de dónde viene y cómo se
actualiza en `biblioteca/ORIGEN.md`). Son 53 guías en inglés, una por tarea. No se cargan solas: esta entrada dice cuál
leer. **Las reglas de la casa (punto 4) ganan sobre lo que diga cualquier guía.**

## 1. Qué guía leer

Abre `biblioteca/<nombre>/SKILL.md` (ruta desde esta carpeta) y, si la guía lo pide, sus `references/`.
Varias guías a la vez está bien (p. ej. un lanzamiento: `launch` + `copywriting` + `social`).

| Pedido | Guía |
|---|---|
| Contexto de una marca (siempre primero, ver punto 2) | `product-marketing` |
| Estudio de mercado, entrevistas, reseñas, qué dicen los clientes | `customer-research` |
| Competencia: quién es, qué cobra, qué promete | `competitor-profiling` |
| Cómo creció otra empresa y qué copiar | `reverse-engineer-marketing` |
| Páginas «X vs Y» o «alternativas a X» | `competitors` |
| Posicionamiento, a quién le hablamos, voz de marca | `product-marketing` (y su `references/brand-voice.md`) |
| Nombre de una app o de algo nuevo | `product-marketing` + `customer-research` + `competitor-profiling` + `aso` (las palabras que la gente busca) |
| Brief de marca antes de un logo o un ícono | `product-marketing` + `competitor-profiling` (ver punto 3) |
| SEO: revisar, por qué no aparece, por qué bajó | `seo-audit` |
| SEO para IA (que ChatGPT, Perplexity o los AI Overviews nos citen) | `ai-seo` |
| Datos estructurados (JSON-LD) | `schema` |
| Qué páginas tener y cómo se enlazan | `site-architecture` |
| Muchas páginas desde una plantilla (por ciudad, por tipo) | `programmatic-seo` |
| Enlaces desde otros sitios | `link-building` |
| Plan de contenido, de qué escribir | `content-strategy` |
| Ficha de App Store o Google Play (título, subtítulo, palabras, capturas) | `aso` |
| Textos de venta de una página | `copywriting` |
| Pulir un texto que ya existe | `copy-editing` |
| Que una página o un formulario convierta más | `cro` |
| Registro y primera vez en la app | `signup`, `onboarding` |
| Pantalla de pago dentro de la app | `paywalls` |
| Precios y planes | `pricing` |
| La oferta (garantías, bonos, urgencia honesta) | `offers` |
| Lanzamiento | `launch` |
| Plan de mercadeo completo | `marketing-plan` |
| Ideas para crecer con poco presupuesto | `marketing-ideas` |
| Varias opiniones expertas sobre una decisión | `marketing-council` |
| Por qué la gente decide como decide | `marketing-psychology` |
| Redes sociales (qué publicar, en qué formato) | `social` |
| Video para mercadeo | `video` |
| Imágenes para mercadeo | `image` |
| Anuncios (estrategia, canal, presupuesto) | `ads` |
| Textos e ideas de un anuncio | `ad-creative` |
| Correos automáticos (bienvenida, seguimiento) | `emails` |
| SMS o WhatsApp de mercadeo | `sms` |
| Prensa y medios | `public-relations` |
| Creadores e influencers | `influencer-marketing` |
| Recomendados y afiliados | `referrals` |
| Alianzas con otras marcas | `co-marketing` |
| Comunidad (Discord, foros, grupos) | `community-marketing` |
| Eventos, ferias, webinars | `events` |
| Directorios (Product Hunt y parecidos) | `directory-submissions` |
| Algo gratis a cambio del correo | `lead-magnets` |
| Una herramienta gratis como mercadeo | `free-tools` |
| Ventanas emergentes y barras | `popups` |
| Pruebas A/B | `ab-testing` |
| Medición: qué contar y cómo | `analytics`, `conversion-tracking` |
| Qué canal trae el dinero | `attribution` |
| Que no se vayan los clientes | `churn-prevention` |
| Ventas: material para cerrar | `sales-enablement`, `revops` |
| Buscar clientes uno a uno | `prospecting`, `cold-email` |
| Un trabajo de mercadeo que se repite solo | `marketing-loops` |

## 2. Primero, el contexto de la marca

Todas las guías leen antes el contexto de la marca (`product-marketing`). Aquí cada marca vive en su carpeta:
`.agents/brands/<slug>/product-marketing.md` (desde la raíz del repo), nunca en `.agents/product-marketing.md`.

| Slug | Marca |
|---|---|
| `spacio-am` | Los alquileres de Spacio AM |
| `alma` | La app de Alma (ahí vive el **Público de Alma** y su sistema visual con el **Modo calma**: manda en todo texto y página que ven terceros) |
| `jam-studio` | Jam Studio (módulo de Alma y app aparte; Decisión 065) |
| (las que nazcan) | Una carpeta nueva con el mismo formato |

- Elige la marca por el pedido (alquileres → `spacio-am`, la app → `alma`, música → `jam-studio`); pregunta solo si de
  verdad no se sabe.
- **Si no existe**, se arma con la guía `product-marketing` en modo «auto-draft from codebase»: lo que ya dicen
  `docs/GLOSARIO.md`, `specs/`, `docs/decisiones/` y las páginas. Lo que es un hecho se averigua; no se le pregunta a Juan
  lo que el repo ya responde. Lo que no está en el repo queda marcado «(por confirmar)». Se crea en un PR.
- Si falta algo que cambia el resultado, pregunta a Juan como dice CLAUDE.md §2: como mucho 3 preguntas, una a la vez,
  cada una con tu opción recomendada.
- Las guías dicen «ask the user»: aquí eso es Juan, solo para lo que el repo no responde.

## 3. Logos e íconos

El mercadeo da el **brief**; el diseño lo hacen las skills de diseño de la sesión; Juan decide mirando.

1. **Brief** (con `product-marketing` y `competitor-profiling`): a quién le habla, qué competencia hay y cómo se ven sus
   logos, qué tiene que sentir quien lo ve (3 a 5 palabras), qué nunca debe parecer y dónde se ve: ícono del App Store,
   pantalla de inicio a 60 pt, notificación, Centro de control, web. Que se lea en chico manda sobre el detalle.
2. **Diseño**: con las skills de diseño que tenga la sesión (logo, marca, dirección de arte), siguiendo el brief.
3. **Decisión**: un banco de prueba A · B · C en Alma › Pruebas (CLAUDE.md §3 y §7; `prueba_visual_subir`). Los
   prototipos no se unen: se tiran.

## 4. Reglas de la casa (ganan sobre la biblioteca)

- **Nada se publica, se manda, se anuncia ni se paga sin el sí de Juan para ese texto exacto**: publicaciones, correos,
  WhatsApp, anuncios, notas de prensa, mensajes a creadores, a socios o a quien sea. Las guías proponen; Juan aprueba.
- **Nada de cuentas, herramientas de pago ni tareas programadas nuevas.** Las integraciones de `tools/` y los
  «partners» de la biblioteca original necesitan cuenta (por eso no se copiaron): son decisión de Juan. Lo que una guía
  haga con una herramienta de pago se hace a mano o con lo que ya tenemos, o se le propone a Juan.
- **Nunca llaves en el chat ni en el repo**: van a las Propiedades del script o a los secretos de GitHub.
- `biblioteca/reverse-engineer-marketing/scripts/teardown.mjs` usa fuentes públicas y gratis: se corre desde el
  scratchpad, sin llaves; sus opciones que piden llave son de pago (decisión de Juan).
- **El repo es público.** En `.agents/brands/` solo datos públicos de producto: nada de huéspedes, dueños, teléfonos,
  correos, cifras privadas ni números de cuenta.
- **Los estudios con datos reales del negocio** (reservas, ingresos, reseñas con nombres, conversaciones) quedan en el
  scratchpad o en el Drive privado, nunca en el repo, los PRs ni los issues.
- **A Juan se le responde en español simple** con el formato de tarjetas (Proyecto › Subproyecto; qué pasaba, qué hice,
  qué necesito; solo lo nuevo; una decisión a la vez; «Acciones» al final; Decisión 128). Las guías están en inglés: lo que se le entrega a Juan va
  en español, y los textos para clientes en el idioma de esos clientes.
- Las palabras de `docs/GLOSARIO.md` mandan: una palabra, un significado.
