# Investigación: alma-navegador
Consultado el 17-dic-2026. Las cifras de otras empresas son públicas (informes, juicios, prensa) y algunas son estimaciones
de terceros: se marcan así. Ninguna cifra es de Spacio AM.

## 1. Cómo ganan dinero los navegadores
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Cuánto paga Google por ser el buscador de Safari? | Apple recibe el **36 %** de lo que Google gana en anuncios de búsqueda hechos desde Safari (dicho en el juicio y confirmado por el CEO de Google); unos **20 000 M USD en 2022** según un documento del juicio (una sola fuente). | [Bloomberg, 13-nov-2023](https://www.bloomberg.com/news/articles/2023-11-13/apple-gets-36-of-google-revenue-from-search-deal-witness-says); [MacRumors](https://www.macrumors.com/2023/11/13/apple-google-safari-search-revenue/); [heise](https://heise.de/-9705644) |
| ¿Y a Firefox? | Mozilla cobró **498 M USD** en regalías en 2024 (casi todo de Google); suscripciones y anuncios, 66 M USD. Con unos 200 M de usuarios activos, son ~**2,5 USD por usuario al año** (cálculo nuestro). | [Mozilla, estados auditados 2024](https://stateof.mozilla.org/pdf/Mozilla%20Fdn%202024%20-%20AuditedFinancials.pdf) |
| ¿Se puede seguir cobrando por ser buscador por defecto? | Sí: el fallo de sep-2025 (juez Mehta) deja a Google pagar por ser el buscador por defecto si el acuerdo no es exclusivo. | [It's FOSS](https://itsfoss.com/news/mozilla-lifeline-is-safe/) |
| ¿Cuánto gana Opera por usuario? | Ingreso 2025: **614,8 M USD**; 284 M de usuarios activos; ingreso por usuario (anuncios + búsquedas) **~2,5 USD al año** (anualizado, 4.º trim. 2025). | [Opera, resultados 2025](https://finviz.com/news/323008/opera-reports-fourth-quarter-and-full-year-2025-results-ahead-of-expectations-announces-300-million-share-repurchase-program); [Opera 3.er trim. 2025](https://investor.opera.com/news-releases/news-release-details/opera-reports-third-quarter-2025-results-ahead-expectations) |
| ¿Y Brave (anuncios propios y recompensas)? | ~**100 M USD** anualizados (1.er trim. 2025) con 101 M de usuarios al mes: ~**1 USD por usuario al año** (cálculo nuestro). En sus anuncios con recompensa, el usuario se lleva el 70 % en BAT. Vende su buscador por API a 5 USD por 1000 búsquedas. | [Brave, 100 M MAU](https://brave.com/blog/100m-mau/); [Stan Ventures](https://www.stanventures.com/news/brave-hits-100-million-users-and-100-million-revenue-5746/); [Sacra (estimación)](https://sacra.com/c/brave/) |
| ¿Un buscador alternativo cuánto gana? | Ecosia vive de los anuncios de Bing o Google en sus resultados, en reparto con Microsoft; ~43 M EUR en 2025 (fuente secundaria). | [Ecosia, cómo gana](https://support.ecosia.org/article/33-how-does-ecosia-make-money); [Wikipedia](https://en.wikipedia.org/wiki/Ecosia) |
| ¿Un navegador chico consigue acuerdo de buscador? | No hay tarifas públicas. Los navegadores chicos entran por la red de socios de Yahoo o Microsoft (o intermediarios) con pago por clic y reparto negociado; el número se conoce con una prueba propia. | [Wikipedia, Search syndication](https://en.wikipedia.org/wiki/Search_syndication); [Google, RPM de consultas](https://support.google.com/adsense/answer/1064709) |
| ¿Cobran suscripción los navegadores con IA? | **Dia** (The Browser Company): Pro a **20 USD/mes** desde ago-2025 (planea de 5 USD a cientos). Atlassian compró la empresa por **610 M USD** en efectivo (sep-2025) y no espera que pese en sus ganancias antes de 2028. | [TechCrunch, 6-ago-2025](https://techcrunch.com/2025/08/06/the-browser-company-launches-a-20-monthly-subscription-for-its-ai-powered-browser); [TechCrunch, 4-sep-2025](https://techcrunch.com/2025/09/04/atlassian-to-buy-arc-developer-the-browser-company-for-610m) |
| ¿Y Perplexity Comet? | Empezó a 200 USD/mes; desde oct-2025 es **gratis** para todos. Suma «Comet Plus» a 5 USD/mes (80 % para los medios). El dinero está en la suscripción de Perplexity, no en el navegador. | [TechRepublic](https://www.techrepublic.com/article/news-perplexity-comet-ai-browser-free/); [Axios, 26-ago-2025](https://www.axios.com/2025/08/26/perplexity-comet-plus-subscription) |

## 2. Lo que exige Apple
| Pregunta | Lo que encontré | Fuente |
|---|---|---|
| ¿Cómo se vuelve navegador por defecto? | Con el permiso administrado `com.apple.developer.web-browser`, pedido en un formulario. Al abrir, la app muestra un campo para la dirección, búsqueda o marcadores; abre la dirección pedida sin desviarla ni meter contenido que la página no trae. | [Apple, Preparing your app to be the default web browser](https://developer.apple.com/documentation/xcode/preparing-your-app-to-be-the-default-browser) |
| ¿Qué no puede usar? | Se rechaza si pide: galería completa, ubicación siempre, HomeKit, **Bluetooth siempre**, **Apple Salud**. No puede reclamar Universal Links de dominios. | misma página de Apple |
| ¿La app de Alma lo cumple? | **No**: pide Apple Salud, Bluetooth siempre, galería completa y ubicación siempre. | alma-app project.yml:197-229 |
| ¿Puede usar otro motor que WebKit? | Fuera de la UE y Japón, no (guía 2.5.6). En la UE desde iOS 17.4 y en Japón desde iOS 26.2, con otro permiso. Para nosotros, WebKit: es el mismo motor del Navegador de Alma y no nos hace falta otro. | [Apple, motores en la UE](https://developer.apple.com/support/alternative-browser-engines); [Apple, Japón](https://developer.apple.com/support/alternative-browser-engines-jp); [The Register](https://www.theregister.com/2025/08/06/apples_webkit_rule_japan/) |
| ¿Qué cobra Apple si vendemos suscripción? | Lo digital dentro de la app paga comisión (15 % el programa chico, 30 % el general). En EE. UU. se puede mandar a pagar afuera; desde dic-2025 Apple puede cobrar una comisión «razonable» también por ese enlace (monto aún sin fijar). Los anuncios y el dinero de un buscador **no** pagan comisión a Apple. | [MacRumors, 11-dic-2025](https://www.macrumors.com/2025/12/11/apple-app-store-fees-external-payment-links/); [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) |

## 3. Cuánto rinde cada modelo por usuario (resumen)
| Modelo | Por usuario activo al año | Quién lo logra |
|---|---|---|
| Acuerdo de buscador, navegador grande | 2 a 2,5 USD (y hasta ~10 a 15 USD en el iPhone, el caso de Apple) | Firefox, Opera, Safari |
| Anuncios propios y recompensas | ~1 USD | Brave |
| Acuerdo de buscador, navegador chico vía socio | menos que Firefox: reparto peor y sin poder de negociación (sin cifra pública; estimamos 0,5 a 1,5 USD) | estimación nuestra |
| Suscripción con IA | 240 USD por pagador; paga un % chico de los usuarios; el gasto de IA se come buena parte | Dia; Comet la dejó gratis |

**Lo parecido que ya hicimos:** el Navegador de Alma con pestañas (alma-app #396), Los 4 en el navegador (alma-app #403), el
Modo enfoque, el Bloqueo de rastreadores (que quita los anuncios de otros: choca con un negocio de anuncios propios) y la
Decisión 065 (app aparte por módulo, «… by Alma»).

**Lo que contradice la idea de negocio propio:** el dinero de los navegadores es de **escala**: ~2 USD por usuario al año
solo se vuelve negocio con decenas de millones de usuarios. Los que cobraron suscripción (Dia, Comet) o los compró una empresa
grande o la volvieron gratis. Y el Bloqueo de rastreadores va contra vivir de anuncios.
