# Spec: nube-ia-local
## Problema
Juan: «Todo el tema de desarrollo de videos y ese tipo de cosas debe de ser con IA local». La Mac no llegó y no quiere esperar.
## Solución
Una máquina con GPU en nuestro Google Cloud que vive apagada, se prende sola cuando hay trabajo, se apaga sola sin trabajo y nunca pasa de US$30 al mes.
## Historias de usuario
### H1 · Pedir una imagen o un video a la IA local (P1)
Como administrador principal, puedo pedir (por Alma, Claude o el Estudio de motion) una imagen o un clip corto y recibirlo en el Drive privado de Alma.
**Por qué esta prioridad:** es lo que pidió.
**Prueba sola:** robot nube_ia_pedir y nube_ia_resultado.
**Escenarios:** 1. **Dado** la máquina apagada, **cuando** pido una imagen, **entonces** se prende, la hace, la guarda y se apaga a los 15 min.
### H2 · Nunca pasar de US$30 (P1)
Como administrador principal, puedo confiar en que la IA local no gasta más de US$30 al mes.
**Por qué esta prioridad:** es la condición de Juan.
**Prueba sola:** dobles de nubeGastoDe_ y nubePuedePrender_.
**Escenarios:** 1. **Dado** US$29,90 gastados, **cuando** llega un pedido, **entonces** el Hub no prende la máquina y lo dice.
### H3 · Ver el estado y el gasto (P2)
Como administrador principal, puedo saber si está prendida, cuánto va del mes y qué falta para usarla.
**Prueba sola:** robot nube_ia_estado.
### H4 · Modelo creativo con uai, solo interno (P2)
Como administrador principal, puedo tener un modelo de pocas negativas para guiones y prompts, que nunca habla con nadie de afuera.
**Prueba sola:** nubeModeloTexto_ se niega para canales de afuera.
## Requisitos
- **R-01**: Sin puertos abiertos ni IP pública.
- **R-02**: Todo lo que se instala, fijado a versión y huella.
- **R-03**: Se apaga sola a los 15 min sin trabajo, sin depender del Hub.
- **R-04**: Sin cupo de GPU, decir qué pedir y dónde, sin esquivarlo.
## Éxito medible
- **E-01**: Costo por imagen y por clip medido en IA_USO durante un mes.
- **E-02**: Ningún mes pasa de US$30.
## Supuestos
- Tarifa estimada de US$0,30 la hora (spot) y US$10 al mes de discos, ajustables por propiedad.
