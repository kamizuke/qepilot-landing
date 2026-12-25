// Entrada aparte del vídeo «Sube un documento y pregúntale al copiloto».
// npx remotion render src/documentos-index.tsx DocumentosCopiloto salida.mp4
import { Composition, registerRoot } from "remotion";
import { DocumentosCopiloto, DocumentosCopilotoVertical, DURACION, FPS } from "./DocumentosCopiloto";

registerRoot(() => (
  <>
    <Composition id="DocumentosCopiloto" component={DocumentosCopiloto} durationInFrames={DURACION} fps={FPS} width={1920} height={1080} />
    <Composition id="DocumentosCopilotoVertical" component={DocumentosCopilotoVertical} durationInFrames={DURACION} fps={FPS} width={1080} height={1920} />
  </>
));
