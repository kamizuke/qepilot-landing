# Calculadora de huella gratuita — manual

Herramienta gratuita para captar contactos: calcula la huella de carbono de
una empresa (alcances 1 y 2) con los factores oficiales del MITECO, sin crear
cuenta. Propuesta completa: doc «Calculadora de huella gratuita para captar
contactos» (https://claude.ai/artifact/8Jc596SZZvbDNaHX3gtnDb). Fase 1
(calculadora e informe) y cuatro partes de la fase 2 (borrado a los 24 meses,
paso a la lista de llamadas, «guárdalo para seguir luego» y aviso anual de
factores nuevos).

- **Calculadora**: `evidran.com/huella` (pública, sale en Google).
- **Informe**: `evidran.com/huella/informe/<enlace>`, que llega por correo
  (no sale en Google).
- **Seguir con un cálculo guardado**: `evidran.com/huella/seguir/<enlace>`,
  que llega por correo (no sale en Google).
- **Baja de los avisos**: `evidran.com/huella/baja/<enlace>`, que va en cada
  aviso anual (no sale en Google).

## Cómo funciona

1. La persona escribe sus consumos: combustibles de instalaciones,
   vehículos, maquinaria, recargas de gas refrigerante (gas y kg) y electricidad
   (comercializadora y kWh). Puede marcar cada dato como «aproximado».
2. Pulsa **Calcular mi huella**: ve el total, el reparto entre alcance 1 y 2
   y el desglose por fuente, con la operación de cada cifra y de dónde sale su
   factor. El cálculo se guarda **sin datos personales**.
   Si una fila empezada no puede entrar en la cifra (falta el PCA, el gas, los
   kg…), sale **Resultado parcial** con lo que falta. Se puede pedir el informe
   igual: el correo, el informe, el objetivo y el texto para clientes lo dicen, y
   a ti te llega en el aviso. Una cantidad que no es un número («3 kg») se marca
   en rojo y no deja calcular ni enviar.
   Los combustibles en kg (biomasa, propano, butano, GNC) dejan elegir **kg o
   t**; se guarda siempre en kg. Si el mismo combustible lleva la misma
   cantidad en dos filas (p. ej. el gasóleo en instalaciones y en vehículos),
   sale un aviso de que puede estar contado dos veces; no se quita nada. La
   biomasa lleva una nota: su CO₂ no se suma (biogénico, criterio del MITECO);
   solo cuentan el CH₄ y el N₂O.
3. Para el informe completo deja correo y empresa (teléfono opcional) y marca
   las casillas: informe (obligatoria), novedades y aviso anual (opcional),
   que le llamen (opcional, solo con teléfono).
4. Le llega un correo con **Ver mi informe**. Abrir el enlace confirma el
   correo y te llega un aviso a `AGENDA_AVISOS_EMAIL` (demo@evidran.com) con
   la empresa, la huella, la fuente principal y lo que ha autorizado.
5. El informe trae: resultado y desglose con factores, **qué pasa si** (luz
   con garantía de origen renovable, un 10 % menos en vehículos, en maquinaria
   y en instalaciones; una reducción por debajo del 1 % sale como «menos del
   1 %»), **objetivo ISO 14001** con porcentaje y año editables,
   **texto para cuestionarios** y **cifras para la calculadora del MITECO**
   con botón de copiar. Se guarda en PDF con el botón de la página (imprimir
   del navegador). Si aceptó novedades, puede darse de baja desde ahí.

6. **Paso a la lista de llamadas.** Al confirmar el correo, si aceptó que le
   llamen y dejó teléfono, entra en `/llamadas` como **contacto caliente**:
   sale arriba del todo («Pidieron que les llamaras (calculadora de huella)»)
   con la nota «Calculadora de huella: 47,2 t CO₂e en 2025; fuente principal…».
   Si es nuevo, se asigna a la persona activa con menos pendientes (sin
   personas, queda sin asignar). Si su teléfono ya estaba en la lista, vuelve
   arriba y la nota se añade a sus notas; si estaba en «No llamar», no se toca.
   Deja de estar destacado en cuanto se anota una llamada. El aviso a
   demo@evidran.com dice qué ha pasado.
7. **Guárdalo para seguir luego.** Debajo de «Calcular mi huella», el enlace
   «Guárdalo y sigue luego» abre una tarjeta que pide correo y empresa (y la
   casilla opcional de avisos y novedades). Se guarda el formulario tal cual,
   también lo que aún no está terminado o no es un número, y le llega un
   correo con **Seguir con mi cálculo**. Ese enlace abre la calculadora como la
   dejó, con su correo y empresa ya puestos para pedir el informe; desde ahí,
   «Guarda los cambios» actualiza lo guardado sin mandar otro correo. Abrir el
   enlace por primera vez confirma el correo y te llega un aviso a
   demo@evidran.com («Cálculo de huella guardado a medias») con lo que lleva
   calculado, marcado como provisional. No pasa a la lista de llamadas: no se le
   pregunta. Si al final pide el informe, es un contacto nuevo con su propio
   enlace y su propio aviso. En la base de datos va en `huella_contacto` con
   `tipo = 'guardado'`, el formulario en `borrador` y sin cálculo.
8. **Aviso anual de factores nuevos.** Cuando la calculadora de la web tiene
   los factores de un año nuevo (el último año de `factoresOficiales.js` pasa,
   por ejemplo, de 2025 a 2026), el cron diario manda un correo «Ya están los
   factores de 2026: calcula tu huella de 2026» a quien marcó la casilla de
   avisos, confirmó su correo y no se ha dado de baja. Un solo correo por
   dirección aunque haya pedido varios informes, con su último cálculo («dio
   47,2 t CO₂e»), el botón **Calcular mi huella de 2026** y su enlace de baja
   (también en la cabecera, para el botón «Cancelar suscripción» de Gmail).
   Salen como mucho 40 al día; el resto, los días siguientes. Ese día te llega
   un resumen a demo@evidran.com con cuántos han salido y cuántos quedan. Si un
   envío falla, se reintenta al día siguiente. La baja vale para todo lo que
   dejó con ese correo y pide pulsar un botón (para que un programa que revisa
   enlaces no dé de baja a nadie). Quien llega después de que estén los
   factores nuevos ya no recibe el aviso de ese año. Columnas: `aviso_anio`
   (último año de factores que conoce) y `baja_hash`.
9. **Borrado a los 24 meses.** Cada día a las 4:00 (UTC) el mismo cron de Vercel
   borra los contactos de la calculadora sin actividad en 24 meses (también
   los cálculos guardados a medias), como dice
   la política de privacidad. Los cálculos no tienen datos personales y se
   quedan. Si se define `CRON_SECRET` en Vercel, el cron la usa; si no, no
   hace falta (solo borra lo que ya debía borrarse).

**Pide tu demo gratis (4 dic 2026).** Al final del informe hay un botón de
un clic. Como el correo ya está confirmado, no pide nada más: manda a
demo@evidran.com el aviso «Pide una demo: <empresa>» (con un botón «Escribir a…»; sin «Responder a», que lo mandaba a spam)
y anota `huella_contacto.demo_pedida_en`. Solo avisa la
primera vez; después el botón sale como «Demo pedida». Si el aviso no sale,
no se anota y la persona ve el error para volver a intentarlo. Migración:
`migraciones/huella-demo.sql`. En la calculadora, el mismo ofrecimiento es un
enlace de correo, porque ahí aún no hay correo.

**¿Recomendarías esta calculadora? (4 dic 2026).** Al final del informe:
Sí/No y un comentario opcional. Una respuesta por informe
(`recomendaria`, `opinion`, `opinion_en` en huella_contacto; migración
`migraciones/huella-opinion.sql`) y aviso «Opinión de la calculadora» a
demo@evidran.com.

**¿Tenéis alguna certificación? (4 dic 2026).** Pregunta opcional de un
clic en el informe: ISO 14001, ISO 9001, Las dos, En proceso o Ninguna
(`huella_contacto.certificacion`; migración `migraciones/huella-certificacion.sql`).
Se puede cambiar; solo la primera respuesta avisa a demo@evidran.com
(«Certificación: … · empresa»). Con «En proceso» o «Ninguna», el bloque de
la demo pasa a «¿Estáis pensando en certificaros?». El aviso de demo incluye
la certificación.

**Avisos de cifras sospechosas.** Además del mismo combustible repetido en
instalaciones y vehículos, avisa si un combustible en kWh tiene la misma
cifra que la luz (un hotel puso 27.201 kWh en gas y en electricidad). Y si
el mismo correo vuelve a pedir informe, el aviso a demo@evidran.com se
titula «Vuelve a calcular» y dice cuándo pidió el anterior.

El cálculo da exactamente lo mismo que el apartado de huella de la app (caso
de prueba: 47,2 t, validado contra el Excel del MITECO con un 0,085 %).

## Puesta en marcha

1. **Supabase → SQL Editor:** pega entero `migraciones/huella-calculadora.sql`
   después `migraciones/huella-fase2.sql` y después
   `migraciones/huella-guardar.sql` y `migraciones/huella-aviso-anual.sql`, y
   pulsa **Run** en cada uno.
   Crean `huella_calculo` y `huella_contacto` (tablas de la web, no de la app),
   la última actividad de cada contacto y el «contacto caliente» de la lista
   de llamadas.
2. **Vercel:** no hace falta ninguna variable nueva; usa las de la agenda
   (Supabase, SMTP, `AGENDA_AVISOS_EMAIL`, `AGENDA_URL_BASE`).
3. **Commit + Push** del repositorio qepilot-landing.
4. **Revisa la política de privacidad** (`privacidad.html`): debe cubrir esta
   finalidad (enviar el informe, avisos si se aceptan, llamada si se acepta) y
   el plazo de conservación (24 meses sin actividad).
5. Prueba con datos reales de una empresa y tu propio correo.

## Mantenimiento: factores nuevos

Cuando el vigía de la app avise de una calculadora nueva del MITECO, se
regeneran los factores en la app (`scripts/huella-factores-miteco.py`) y se
copian a la web:

```bash
node tools/copiar-factores-huella.mjs
```

Después, Commit + Push en los dos repositorios.

**Ojo: al subir los factores de un año nuevo a la web sale el aviso anual** al
día siguiente a las 4:00 (UTC), solo. Antes de subirlos, revisa el texto del
correo en `correoAvisoAnual` (`api/huella/_acciones.js`) y comprueba la
calculadora con el año nuevo.

## Lo que queda para la fase 2

- Alta de prueba de Evidran con el cálculo ya cargado.

Los refrigerantes se añadieron el 2 nov 2026, igual que en la app: kg recargados
× PCA, en alcance 1, con la pestaña 5 del MITECO en dos tablas (columna F y
columnas I a M). Los cálculos guardados antes siguen dando lo mismo.

Cambio respecto a la propuesta: el escenario «pasar de gasóleo a gas natural»
se cambió por «un 10 % menos en instalaciones», porque necesita conversiones
de litros a kWh que la calculadora oficial no trae. El «modo rápido» de la
fase 1 es marcar cada dato como aproximado.

## Dónde está cada cosa

| Pieza | Fichero |
|---|---|
| Página de la calculadora | `public/huella.html` |
| Página del informe | `public/huella-informe.html` |
| Página de baja de los avisos | `public/huella-baja.html` |
| Cálculo (navegador y servidor) | `public/huella/calculo.js` |
| Factores oficiales (copiados de la app) | `public/huella/factoresOficiales.js`, `public/huella/comercializadoras.js` |
| Endpoint | `api/huella/calculadora.js` |
| Acciones y textos de los correos | `api/huella/_acciones.js` |
| Acceso a Supabase | `api/huella/_datos.js` |
| Migraciones | `migraciones/huella-calculadora.sql`, `migraciones/huella-fase2.sql`, `migraciones/huella-guardar.sql`, `migraciones/huella-aviso-anual.sql` |
| Pruebas | `tests/huella.test.js` |
| Copiar factores | `tools/copiar-factores-huella.mjs` |
| Servidor local | `tools/agenda-local.mjs` (`/huella`, correos en `/_correos`) |
| Rutas (`/huella/seguir/<enlace>` y `/huella/baja/<enlace>` incluidas), no-indexar y cron diario | `vercel.json`, `public/sitemap.xml` |

## Validación externa (10 dic 2026)

- Factores comprobados contra el Excel v17 del MITECO: coinciden.
- Cantidades: «0.125» se lee como 0,125 (el punto solo es de miles en grupos de tres tras una cifra distinta de 0). Con punto o coma, debajo del campo sale «Se lee: …» para ver cómo se ha entendido («1.250» → 1.250).
- Las cifras para la calculadora oficial llevan todos los decimales (0,125, no 0,13).
- La comercializadora se busca sin distinguir mayúsculas, tildes, espacios ni signos, y se guarda con el nombre oficial.
- Menos de 10 kg se muestran con las cifras que hagan falta (4 kg → 0,004 t), nunca «0,00».
- Textos: ya no se dice «cifras listas para el registro», sino «cifras ordenadas para pasarlas a la calculadora oficial del MITECO». Se avisa de que no recoge emisiones de proceso ni calor, vapor o frío comprados.
- «1.250» o «1,250» (una cifra de 1 a 3 dígitos, separador y tres cifras) no se adivina: el campo se pone en naranja, debajo salen dos botones («1.250 kWh» o «1,25 kWh») y no se calcula ni se envía hasta elegir.
- Alcance 2 a 0: solo se dice «garantía de origen renovable» si la persona la marcó. Si es una comercializadora con factor 0 sin garantía marcada, el texto dice que el MITECO le da factor 0.
- Si se elige la lectura decimal y vuelve a ser dudosa («1.234» → «1,234»), se guarda con un cero al final («1,2340»): misma cantidad y ya no vuelve a preguntar.
