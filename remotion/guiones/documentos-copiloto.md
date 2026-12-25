# Vídeo · Sube un documento y pregúntale al copiloto

Para la landing, 39,5 s, en dos formatos: horizontal (16:9, 1920×1080) y vertical para móvil (9:16, 1080×1920). Pensado sin sonido.

- **Público:** responsable de calidad.
- **Dolor:** la respuesta está escrita en un procedimiento, pero hay que encontrar el archivo, la edición y el apartado. La culpa es de las carpetas, no de la persona.
- **Valor:** preguntas y te contesta tu propio procedimiento, con edición y apartado.
- **Objeción:** «ya tengo mi sistema en documentos» → esos documentos son los que contestan.
- **Pantallas:** capturas reales de la app, organización de pruebas, PG-07 ficticio.

| Segundos | Rótulo | Pantalla |
|---|---|---|
| 0–4,7 | ¿Cuántos lotes de un proveedor nuevo hay que inspeccionar, según nuestro procedimiento? | Solo la pregunta |
| 4,7–9,6 | Está escrito. En alguno de estos archivos. | Lista de archivos (ilustrativa) |
| 9,6–15 | Sube el procedimiento para que Evidran te responda | Documentos en vigor, «Subir un documento» |
| 15–18,4 | Evidran lee el código, el nombre y la edición | Los tres campos, rellenados a partir del PDF |
| 18,4–22,2 | Tú compruebas los datos y guardas | La fecha se pone a mano porque el PDF no la trae |
| 22,2–28 | Pregunta con tus palabras | Copiloto con la pregunta |
| 28–35 | Contesta tu procedimiento, con edición y apartado | Respuesta real, resaltada la cita |
| 35–39,5 | Tus documentos, a mano cuando preguntas | Logo y evidran.com |

**Retoques en pantalla:** el PG-07 ya estaba dado de alta en la organización de pruebas, así que se ocultó de la lista (y el aviso de repetido) para enseñar la primera subida. Arrastre del archivo, tecleo y cursor son animación; la espera real de la respuesta está acortada.

**Montaje:** desde `remotion/`, `npx remotion render src/documentos-index.tsx DocumentosCopiloto salida.mp4 --muted` (o `DocumentosCopilotoVertical` para el vertical).

**No se dice:** que lea carpetas solo, que haga búsqueda «inteligente» ni que acierte siempre.
