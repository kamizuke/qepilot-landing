// «Sube un documento y pregúntale al copiloto» · vídeo de la landing, sin sonido.
// Dos formatos con los mismos tiempos: horizontal (16:9) y vertical para móvil (9:16).
// Guion: guiones/documentos-copiloto.md. Pantallas reales de la app (25/12/2026 y 22/12/2026),
// organización de pruebas y procedimiento PG-07 ficticio.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FUENTE, fuentes } from "./Anuncio01";

export const FPS = 30;
export const DURACION = 39.5 * FPS;
const TINTA = "#16202B", SUAVE = "#4A5563", AZUL = "#2563EB", FONDO = "#E9EDF3", PAPEL = "#F7F6F2";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sale = Easing.bezier(0.16, 1, 0.3, 1), viaje = Easing.bezier(0.65, 0, 0.15, 1);
const useT = () => useCurrentFrame() / FPS;
const p = (t: number, a: number, d = 0.6, e = sale) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const ruta = (t: number, c: [number, number][]) =>
  interpolate(t, c.map((x) => x[0]), c.map((x) => x[1]), { ...cl, easing: viaje });
const img = (n: string) => staticFile(`documentos/${n}`);

/** Muestra a sus hijos entre a y b segundos, con entrada y salida suaves. */
const Tramo: React.FC<{ a: number; b: number; children: React.ReactNode; st?: React.CSSProperties; dy?: number }> = ({ a, b, children, st, dy = 26 }) => {
  const t = useT();
  if (t < a || t > b) return null;
  const e = p(t, a, 0.6), s = p(t, b - 0.35, 0.35, viaje);
  return <div style={{ position: "absolute", opacity: e * (1 - s), transform: `translateY(${(1 - e) * dy}px)`, ...st }}>{children}</div>;
};

const rotulo: React.CSSProperties = { fontSize: 72, fontWeight: 750, letterSpacing: "-0.03em", lineHeight: 1.1, color: TINTA };
const tarjeta: React.CSSProperties = { background: PAPEL, borderRadius: 26, overflow: "hidden", boxShadow: "0 30px 80px rgba(22,32,43,.16)" };

const Cursor: React.FC<{ x: number; y: number; clics: number[]; ver: number }> = ({ x, y, clics, ver }) => {
  const t = useT();
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: ver }}>
      {clics.map((c) => {
        const k = p(t, c, 0.5);
        return k > 0 && k < 1 ? <div key={c} style={{ position: "absolute", left: -45, top: -45, width: 90, height: 90, borderRadius: 90, border: `4px solid ${AZUL}`, opacity: 1 - k, transform: `scale(${0.3 + k * 0.8})` }} /> : null;
      })}
      <svg width="44" height="54" viewBox="0 0 22 27" style={{ position: "absolute", left: -3, top: -3, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.3))" }}>
        <path d="M2 2v19l5-4.6 3.4 7.8 3.6-1.6-3.4-7.6H17z" fill={TINTA} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

const IconoDoc: React.FC<{ s?: number; c?: string }> = ({ s = 40, c = SUAVE }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);

const ARCHIVOS = [
  ["PG-07 Recepción de material.pdf", "Calidad › Procedimientos"],
  ["PG-07 Recepción ed2.docx", "Calidad › Antiguos"],
  ["Recepción material REVISADO.docx", "Compras › Compartido"],
  ["Copia de PG-07.pdf", "Almacén"],
  ["Plan de inspección.xlsx", "Calidad › Registros"],
];

const Archivos: React.FC<{ v?: boolean }> = ({ v }) => {
  const t = useT();
  return (
    <div style={{ ...tarjeta, width: v ? 960 : 1300, background: "#fff" }}>
      {ARCHIVOS.map(([n, d], i) => {
        const k = p(t, 5 + i * 0.16, 0.5);
        return (
          <div key={n} style={{ display: "flex", alignItems: "center", gap: 26, padding: v ? "30px 36px" : "25px 40px", borderTop: i ? "2px solid #EDEFF2" : undefined, opacity: k, transform: `translateY(${(1 - k) * 18}px)` }}>
            <IconoDoc s={v ? 52 : 40} />
            <div style={{ flex: 1, display: "flex", flexDirection: v ? "column" : "row", alignItems: v ? "flex-start" : "center", gap: v ? 8 : 26 }}>
              <span style={{ fontSize: v ? 44 : 38, fontWeight: 600, color: TINTA, flex: v ? undefined : 1 }}>{n}</span>
              <span style={{ fontSize: v ? 32 : 28, color: SUAVE }}>{d}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------- Subida: la captura mide 2560×1100. En horizontal cabe entera; en vertical
// se ve una ventana de 1163 px que la cámara lleva de un lado a otro ----------
const T = { abrir: 12.3, soltar: 14.6, fecha: 18.9, guardar: 21 };
const Subida: React.FC<{ v?: boolean }> = ({ v }) => {
  const t = useT();
  const E = v ? 0.86 : 1600 / 2560, ancho = v ? 1000 : 1600, alto = v ? 946 : 688;
  const capa = (n: string, a: number) => <Img src={img(n)} style={{ position: "absolute", left: 0, top: 0, width: 2560 * E, maxWidth: "none", opacity: a === 0 ? 1 : p(t, a, 0.22, Easing.linear) }} />;
  // punta del cursor, en píxeles de la captura
  const x = ruta(t, v ? [[11, 1900], [11.9, 1640], [12.7, 1640], [13.4, 500], [14.5, 180], [15.2, 180], [16.4, 900], [17.2, 1900], [18.5, 2200], [19.6, 2200], [20.7, 2420]] : [[10.4, 1900], [11.9, 1640], [12.7, 1640], [13.3, 2250], [14.5, 900], [15.2, 900], [16.4, 1500], [17.6, 1500], [18.5, 2200], [19.6, 2200], [20.7, 2420]]);
  const y = ruta(t, v ? [[11, 900], [11.9, 415], [12.7, 415], [13.4, 1050], [14.5, 620], [15.2, 620], [16.4, 1020], [17.2, 1020], [18.5, 875], [19.6, 875], [20.7, 1020]] : [[10.4, 900], [11.9, 415], [12.7, 415], [13.3, 1080], [14.5, 620], [15.2, 620], [16.4, 1010], [17.6, 1010], [18.5, 875], [19.6, 875], [20.7, 1020]]);
  const lleva = t > 13.2 && t < T.soltar + 0.25;
  // recuadro suave sobre lo que ha rellenado Evidran
  // cámara: se acerca a la ficha y luego va a la fecha y a «Guardar»
  const der = -(2560 * E - ancho);
  const zoom = v ? 1 : ruta(t, [[14.9, 1], [15.9, 1.25]]);
  const camX = ruta(t, v ? [[10.7, 0], [11.5, der], [12.6, der], [13.3, 0], [16.6, 0], [17.4, der]] : [[17.9, 0], [18.7, -400]]);
  const camY = v ? 0 : ruta(t, [[14.9, 0], [15.9, -172]]);
  const marca = p(t, 16, 0.4) * (1 - p(t, 18.2, 0.4));
  return (
    <div style={{ position: "relative", width: ancho, height: alto }}>
      <div style={{ ...tarjeta, position: "absolute", inset: 0 }}>
       <div style={{ position: "absolute", inset: 0, transform: `translate(${camX}px, ${camY}px) scale(${zoom})`, transformOrigin: "0 0" }}>
        {capa("a.png", 0)}{capa("b.png", T.abrir + 0.1)}{capa("c.png", T.soltar + 0.2)}{capa("d.png", T.fecha)}
        {[[26, 816, 446], [506, 816, 1132], [1671, 816, 350]].map(([l, a, w]) => (
          <div key={l} style={{ position: "absolute", left: l * E, top: a * E, width: w * E, height: 112 * E, borderRadius: 18, boxShadow: `inset 0 0 0 4px ${AZUL}`, background: "rgba(37,99,235,.08)", opacity: marca }} />
        ))}
      {lleva && (
        <div style={{ position: "absolute", left: (x * E + 22) / (v ? 1.35 : 1), top: (y * E + 26) / (v ? 1.35 : 1), display: "flex", gap: 14, alignItems: "center", background: "#fff", borderRadius: 14, padding: "14px 22px", boxShadow: "0 14px 34px rgba(22,32,43,.24)", fontSize: 27, fontWeight: 650, whiteSpace: "nowrap", color: TINTA, zoom: v ? 1.35 : 1, opacity: p(t, 13.2, 0.25) * (1 - p(t, T.soltar, 0.25)) }}>
          <IconoDoc s={32} c={AZUL} />PG-07 Recepción de material.pdf
        </div>
      )}
      <Cursor x={x * E} y={y * E} clics={[T.abrir - 0.15, T.fecha - 0.25, T.guardar]} ver={p(t, v ? 11 : 10.4, 0.4)} />
       </div>
      </div>
    </div>
  );
};

// ---------- Copiloto: captura de 1140×1350, por piezas ----------
const PREGUNTA = "¿Cuántos lotes de un proveedor nuevo hay que inspeccionar, según el PG-07?";
const Pieza: React.FC<{ x: number; y: number; w: number; h: number; a: number }> = ({ x, y, w, h, a }) => {
  const k = p(useT(), a, 0.55);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
      <Img src={img("copiloto.png")} style={{ position: "absolute", left: -x, top: -y, width: 1140 }} />
    </div>
  );
};
const Copiloto: React.FC<{ v?: boolean }> = ({ v }) => {
  const t = useT();
  const K = v ? 1000 / 1140 : 940 / 1350, f = K / (940 / 1350);
  const enviado = 26.4;
  const n = Math.round(interpolate(t, [23.2, 25.8], [0, PREGUNTA.length], cl));
  const escribe = t > 23 && t < enviado;
  const luz = (a: number) => interpolate(t, [a, a + 0.7], [0, 100], { ...cl, easing: viaje });
  return (
    <div style={{ position: "relative", width: 1140 * K, height: 1350 * K }}>
      <div style={{ position: "absolute", width: 1140, height: 1350, transform: `scale(${K})`, transformOrigin: "0 0", borderRadius: 42, overflow: "hidden", boxShadow: "0 40px 110px rgba(22,32,43,.22)" }}>
        <Img src={img("copiloto.png")} style={{ position: "absolute", width: 1140 }} />
        <div style={{ position: "absolute", left: 4, right: 4, top: 152, height: 1000, background: "#F6F7F2" }} />
        {escribe && (
          <div style={{ position: "absolute", left: 60, top: 1212, width: 780, height: 84, background: "#fff", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: n > 36 ? "flex-end" : "flex-start", fontSize: 41, color: TINTA, whiteSpace: "nowrap" }}>
            <span style={{ paddingLeft: 16 }}>{PREGUNTA.slice(0, n)}<span style={{ color: AZUL, opacity: Math.floor(t * 2.4) % 2 ? 0 : 1 }}>|</span></span>
          </div>
        )}
        {escribe && n > 0 && (
          <div style={{ position: "absolute", left: 885, top: 1197, width: 216, height: 114, borderRadius: 26, background: "#5363E2", color: "#fff", fontSize: 40, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>Enviar</div>
        )}
        {t >= enviado && <Pieza x={148} y={190} w={950} h={190} a={enviado} />}
        {t > 26.9 && t < 28 && (
          <div style={{ position: "absolute", left: 46, top: 408, background: "#fff", border: "3px solid #E6E7E1", borderRadius: 32, padding: "34px 40px", display: "flex", gap: 16 }}>
            {[0, 1, 2].map((i) => <i key={i} style={{ width: 18, height: 18, borderRadius: 18, background: SUAVE, opacity: 0.3 + 0.6 * Math.max(0, Math.sin(t * 9 - i * 0.9)) }} />)}
          </div>
        )}
        {t >= 28 && <Pieza x={44} y={405} w={948} h={698} a={28} />}
        {([[86, 446, 828, 29.2], [86, 509, 690, 29.8]] as const).map(([l, a, w, d]) => (
          <div key={a} style={{ position: "absolute", left: l - 6, top: a, width: w + 6, height: 54, borderRadius: 10, background: "#BFD6FF", mixBlendMode: "multiply", clipPath: `inset(0 ${100 - luz(d)}% 0 0)` }} />
        ))}
      </div>
      <Cursor x={interpolate(t, [24.6, 25.9], [640, 690], { ...cl, easing: viaje }) * f} y={interpolate(t, [24.6, 25.9], [1010, 880], { ...cl, easing: viaje }) * f} clics={[26.2]} ver={p(t, 24.6, 0.4) * (1 - p(t, 27, 0.4))} />
    </div>
  );
};

const Nota: React.FC<{ tam?: number }> = ({ tam = 26 }) => <span style={{ fontSize: tam, fontWeight: 550, color: SUAVE }}>Producto real · Datos de ejemplo</span>;

export const DocumentosCopiloto: React.FC = () => (
  <AbsoluteFill style={{ background: FONDO, fontFamily: FUENTE }}>
    <style>{fuentes}</style>
    {/* 1 · La pregunta. Sin entrada: el primer fotograma ya se lee. */}
    <Tramo a={-1} b={4.7} st={{ left: 210, right: 210, top: 300, textAlign: "center" }}>
      <div style={{ ...rotulo, fontSize: 104 }}>¿Cuántos lotes de un proveedor nuevo hay que inspeccionar, según nuestro procedimiento?</div>
    </Tramo>
    {/* 2 · Los archivos */}
    <Tramo a={4.7} b={9.6} st={{ left: 0, right: 0, top: 120, display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
      <div style={rotulo}>Está escrito. En alguno de estos archivos.</div>
      <Archivos />
    </Tramo>
    {/* 3 · La subida */}
    <Tramo a={9.6} b={15} st={{ left: 160, top: 120 }}><div style={{ ...rotulo, fontSize: 66 }}>Sube el procedimiento para que Evidran te responda</div></Tramo>
    <Tramo a={15} b={18.4} st={{ left: 160, top: 120 }}><div style={{ ...rotulo, fontSize: 66 }}>Evidran lee el código, el nombre y la edición</div></Tramo>
    <Tramo a={18.4} b={22.2} st={{ left: 160, top: 120 }}><div style={{ ...rotulo, fontSize: 66 }}>Tú compruebas los datos y guardas</div></Tramo>
    <Tramo a={9.6} b={22.2} st={{ left: 160, top: 250 }}><Subida /></Tramo>
    <Tramo a={9.8} b={22.2} st={{ left: 160, top: 975 }}><Nota /></Tramo>
    {/* 4 · El copiloto */}
    <Tramo a={22.2} b={28} st={{ left: 160, top: 400, width: 760 }}><div style={{ ...rotulo, fontSize: 88 }}>Pregunta con tus palabras</div></Tramo>
    <Tramo a={28} b={35} st={{ left: 160, top: 350, width: 760 }}><div style={{ ...rotulo, fontSize: 88 }}>Contesta tu procedimiento, con edición y apartado</div></Tramo>
    <Tramo a={22.2} b={35} st={{ left: 970, top: 70 }}><Copiloto /></Tramo>
    <Tramo a={22.4} b={35} st={{ left: 160, top: 975 }}><Nota /></Tramo>
    {/* 5 · Cierre: se queda hasta el final */}
    <Tramo a={35} b={60} st={{ left: 0, right: 0, top: 270, display: "flex", flexDirection: "column", alignItems: "center", gap: 70, textAlign: "center" }}>
      <Img src={staticFile("anuncio01/evidran-logo.svg")} style={{ height: 130 }} />
      <div style={{ ...rotulo, fontSize: 96, width: 1300 }}>Tus documentos, a mano cuando preguntas</div>
      <div style={{ fontSize: 42, fontWeight: 650, color: AZUL }}>evidran.com</div>
    </Tramo>
  </AbsoluteFill>
);

// ---------- Vertical (1080×1920), para móvil ----------
const grande: React.CSSProperties = { ...rotulo, fontSize: 86 };
const arriba: React.CSSProperties = { left: 60, right: 60, top: 290, height: 300, display: "flex", alignItems: "flex-end" };
export const DocumentosCopilotoVertical: React.FC = () => (
  <AbsoluteFill style={{ background: FONDO, fontFamily: FUENTE }}>
    <style>{fuentes}</style>
    <Tramo a={-1} b={4.7} st={{ left: 70, right: 70, top: 590, textAlign: "center" }}>
      <div style={{ ...rotulo, fontSize: 116 }}>¿Cuántos lotes de un proveedor nuevo hay que inspeccionar, según nuestro procedimiento?</div>
    </Tramo>
    <Tramo a={4.7} b={9.6} st={arriba}><div style={grande}>Está escrito. En alguno de estos archivos.</div></Tramo>
    <Tramo a={4.7} b={9.6} st={{ left: 60, top: 650 }}><Archivos v /></Tramo>
    <Tramo a={9.6} b={15} st={arriba}><div style={grande}>Sube el procedimiento para que Evidran te responda</div></Tramo>
    <Tramo a={15} b={18.4} st={arriba}><div style={grande}>Evidran lee el código, el nombre y la edición</div></Tramo>
    <Tramo a={18.4} b={22.2} st={arriba}><div style={grande}>Tú compruebas los datos y guardas</div></Tramo>
    <Tramo a={9.6} b={22.2} st={{ left: 40, top: 650 }}><Subida v /></Tramo>
    <Tramo a={9.8} b={22.2} st={{ left: 60, top: 1630 }}><Nota tam={32} /></Tramo>
    <Tramo a={22.2} b={28} st={{ ...arriba, top: 130 }}><div style={grande}>Pregunta con tus palabras</div></Tramo>
    <Tramo a={28} b={35} st={{ ...arriba, top: 130 }}><div style={grande}>Contesta tu procedimiento, con edición y apartado</div></Tramo>
    <Tramo a={22.2} b={35} st={{ left: 40, top: 490 }}><Copiloto v /></Tramo>
    <Tramo a={22.4} b={35} st={{ left: 60, top: 1720 }}><Nota tam={32} /></Tramo>
    <Tramo a={35} b={60} st={{ left: 60, right: 60, top: 610, display: "flex", flexDirection: "column", alignItems: "center", gap: 90, textAlign: "center" }}>
      <Img src={staticFile("anuncio01/evidran-logo.svg")} style={{ height: 150 }} />
      <div style={{ ...rotulo, fontSize: 112 }}>Tus documentos, a mano cuando preguntas</div>
      <div style={{ fontSize: 54, fontWeight: 650, color: AZUL }}>evidran.com</div>
    </Tramo>
  </AbsoluteFill>
);
