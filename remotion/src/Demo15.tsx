// Demo 15 · «El relevo» (16:9, 60 fps). Responsable de calidad: plantillas sueltas por área y
// conocimiento que se va con la persona. Dos preguntas quedan sin respuesta en el primer acto
// («¿cuántas NC abiertas?», «¿cómo resolvimos lo de la rebaba?») y Evidran las contesta en el segundo.
// Pantallas reales de la app (copia local del robot, 24/12/2026) con la empresa ficticia
// «Inyectados Rívora». Las respuestas de la entrevista son las que dio Evidran al grabar el anuncio 1.
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, interpolateColors, staticFile, useCurrentFrame } from "remotion";
import { FUENTE, fuentes } from "./Anuncio01";
import { PLANTILLAS } from "./Demo15Plantillas";

export const FPS15 = 60;
export const DURACION_DEMO15 = 92 * FPS15;
const AZUL = "#2563EB", TEAL = "#15B8A6", TINTA = "#16202B", CREMA = "#F7F6F2", NOCHE = "#0E1E2D";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sale = Easing.bezier(0.16, 1, 0.3, 1), viaje = Easing.bezier(0.65, 0, 0.15, 1);
const useT = () => useCurrentFrame() / FPS15;
/** 0→1 entre a y a+d segundos */
const p = (t: number, a: number, d = 0.7, e = sale) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const azar = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** valor con paradas [segundo, valor]; viaja suave entre ellas */
const ruta = (t: number, c: [number, number][], e = viaje) =>
  c.length === 1 ? c[0][1] : interpolate(t, c.map((x) => x[0]), c.map((x) => x[1]), { ...cl, easing: e });

// ---------- Titular: las palabras suben desde su renglón ----------
const Titular: React.FC<{ de: number; a: number; lineas: string[]; st?: React.CSSProperties; color?: string; acento?: string; tam?: number; centro?: boolean }> = ({ de, a, lineas, st, color = TINTA, acento = AZUL, tam = 92, centro }) => {
  const t = useT();
  if (t < de - 0.05 || t > a + 0.5) return null;
  const fuera = p(t, a, 0.4, Easing.in(Easing.cubic));
  let n = 0;
  return (
    <div style={{ position: "absolute", fontFamily: FUENTE, fontWeight: 800, fontSize: tam, lineHeight: 1.06, letterSpacing: -tam * 0.028, color, opacity: 1 - fuera, transform: `translateY(${-fuera * 26}px)`, textAlign: centro ? "center" : "left", ...st }}>
      {lineas.map((l, i) => (
        <div key={i}>
          {l.split(" ").map((w, k) => {
            const q = p(t, de + n++ * 0.065, 0.75);
            const az = w.startsWith("*");
            return (
              <span key={k} style={{ display: "inline-block", overflow: "hidden", verticalAlign: "top", padding: "0 .04em .16em 0", marginBottom: "-.16em", marginRight: "0.2em" }}>
                <span style={{ display: "inline-block", transform: `translateY(${(1 - q) * 112}%)`, color: az ? acento : undefined }}>{w.replace(/\*/g, "").replace(/_/g, "\u00a0")}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

// ---------- Primer acto: la pared de plantillas ----------
const NOMBRES = ["FO-08_informe_NC.docx", "NC producción 2026.xlsx", "FO-08_compras_BUENA.docx", "NC almacén (escaneado).pdf", "NC_laboratorio_v3.xlsx", "FO-08 Rev.1.docx", "FO-08 (copia).docx", "NC producción 2026 (2).xlsx", "FO-08_v2_FINAL.docx", "NC almacén marzo.pdf", "registro NC nuevo.xlsx", "FO-08_compras.docx", "FO-08_v2_FINAL2.docx", "NC_lab_NO TOCAR.xlsx", "NC turno noche.xlsx", "FO-08 montaje.docx", "Copia de FO-08.docx", "NC almacén abril.pdf", "compras_incid.docx", "NC 2025 (usar esta).xlsx", "FO-08_Marta.docx", "NC_lab_v4.xlsx", "NC sin número.pdf", "FO-08_borrador.docx"];
const TIPO = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 2, 0, 4, 1, 5, 0, 3, 2, 1, 0, 4, 3, 5];
// columna y fila alrededor de la buena
const SITIO: [number, number][] = [[0, 0], [1, 0], [0, 1], [-1, 0], [1, -1], [0, -1], [-1, 1], [1, 1], [-1, -1], [2, 0], [2, 1], [2, -1], [-2, 0], [-2, 1], [-2, -1], [3, 0], [3, 1], [3, -1], [0, 2], [1, 2], [-1, 2], [0, -2], [1, -2], [2, 2]];
const HOJAS = SITIO.map(([c, f], i) => ({
  x: c * 432 + (i ? (azar(i) - 0.5) * 90 : 0),
  y: f * 600 + (i ? (azar(i + 40) - 0.5) * 120 : 0),
  r: i ? (azar(i + 80) - 0.5) * 13 : 0,
  tipo: TIPO[i], nombre: NOMBRES[i],
  nace: i === 0 ? 0.35 : i < 6 ? 5.3 + (i - 1) * 0.55 : 8.1 + (i - 6) * 0.13,
  padre: i === 0 ? 0 : i < 6 ? 0 : 1 + (i % 5),
}));

// Pantalla de la lista: posición en el lienzo y encuadre (la usan también las hojas al recogerse)
const MARCO = { x: 210, y: 204, w: 1500, h: 843 };
const FILA_Y = [388, 455.6, 523.3, 590.9, 658.5, 726.1, 793.8];
const ESC_L = 1500 / 1560;
const LLEGA = (fila: number) => 38.2 + fila * 0.2;

/** encima: al recogerse vuelan por delante de la pantalla; antes van detrás de todo */
const Pared: React.FC<{ encima?: boolean }> = ({ encima = false }) => {
  const t = useT();
  if (t > 41.5 || (t >= 36) !== encima) return null;
  const z = ruta(t, [[0, 1.5], [5, 1.42], [8.2, 0.86], [11.2, 0.5], [19, 0.485], [29, 0.46]]);
  const ax = ruta(t, [[0, 1375], [5, 1365], [8.2, 1290], [11.2, 1300], [29, 1320]]);
  const tenue = p(t, 12, 0.8) * (1 - p(t, 18.6, 0.8));
  const cae = p(t, 26.6, 2.4, Easing.in(Easing.quad));
  const vuelve = p(t, 36.1, 1.1, Easing.inOut(Easing.quad));
  return (
    <AbsoluteFill style={{ zIndex: 0 }}>
      {HOJAS.map((h, i) => {
        const nace = p(t, h.nace, i < 6 ? 0.95 : 0.7);
        if (nace <= 0) return null;
        const pa = HOJAS[h.padre];
        const k = i === 0 ? 1 : nace;
        const vaiven = Math.sin(t * 0.7 + i * 1.7) * 5;
        let x = ax + mix(pa.x, h.x, k) * z;
        let y = 540 + (mix(pa.y, h.y, k) + vaiven + (i === 0 ? (1 - nace) * 700 : 0)) * z;
        let r = mix(pa.r, h.r, k) + Math.sin(t * 0.5 + i) * 0.4;
        let e = z * (i === 0 ? 1 : mix(0.86, 1, nace));
        // Marta se va: las hojas pierden el sitio
        const c = cae * (1 - vuelve);
        y += c * (60 + azar(i + 7) * 190); r += c * (azar(i + 9) - 0.5) * 46; x += c * (azar(i + 3) - 0.5) * 120;
        let op = Math.min(1, nace * 1.6) * (1 - tenue * 0.62) * mix(1, 0.13, p(t, 28, 1.3) * (1 - vuelve));
        // Evidran: cada una vuela a su fila
        const fila = i % 7, sal = LLEGA(fila) - 1.05 + Math.floor(i / 7) * 0.07;
        const v = p(t, sal, 1.05, viaje);
        if (v > 0) {
          const dx = MARCO.x + 335 * ESC_L, dy = MARCO.y + (FILA_Y[fila] + 34) * ESC_L;
          const arco = Math.sin(v * Math.PI) * (azar(i + 5) - 0.5) * 260;
          x = mix(x, dx, v); y = mix(y, dy, v) + arco; r = mix(r, 0, v); e = mix(e, 0.085, v);
          op *= 1 - p(t, sal + 0.9, 0.2, Easing.linear);
        }
        const P = PLANTILLAS[h.tipo];
        const etiqueta = p(t, h.nace + 0.4, 0.4) * (i ? 1 : p(t, 5.2, 0.4)) * (1 - p(t, 25.8, 0.5));
        return (
          <div key={i} style={{ position: "absolute", left: x - 210, top: y - 297, width: 420, height: 594, transform: `rotate(${r}deg) scale(${e})`, opacity: op, zIndex: i === 0 ? 5 : i, filter: tenue > 0.01 ? `blur(${tenue * 2.5}px)` : undefined }}>
            <div style={{ position: "absolute", inset: 0, background: "#fff", borderRadius: 5, overflow: "hidden", boxShadow: "0 2px 4px rgba(22,32,43,.12), 0 26px 60px rgba(22,32,43,.20)" }}><P /></div>
            <div style={{ position: "absolute", left: 14, bottom: -22, padding: "8px 16px", borderRadius: 9, background: TINTA, color: "#fff", fontFamily: FUENTE, fontWeight: 600, fontSize: 25, whiteSpace: "nowrap", opacity: etiqueta }}>{h.nombre}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------- La pregunta del auditor, sin respuesta ----------
const Bocadillo: React.FC<{ de: number; a: number; x: number; y: number; quien: string; texto: string; fondo?: string; color?: string; tam?: number; mio?: boolean; escribe?: number }> = ({ de, a, x, y, quien, texto, fondo = "#fff", color = TINTA, tam = 44, mio, escribe = 0 }) => {
  const t = useT();
  if (t < de || t > a + 0.4) return null;
  const q = p(t, de, 0.6), f = p(t, a, 0.35, Easing.in(Easing.cubic));
  const pensando = t < de + escribe;
  return (
    <div style={{ position: "absolute", [mio ? "right" : "left"]: x, top: y, fontFamily: FUENTE, opacity: q * (1 - f), transform: `translateY(${(1 - q) * 34 - f * 18}px) scale(${mix(0.94, 1, q)})`, transformOrigin: mio ? "100% 100%" : "0 100%" }}>
      <div style={{ fontSize: 26, fontWeight: 600, color: t < 29 ? "#5D6875" : "#9DB2C6", margin: "0 0 10px 6px", textAlign: mio ? "right" : "left" }}>{quien}</div>
      <div style={{ background: fondo, color, borderRadius: 24, padding: `${tam * 0.55}px ${tam * 0.8}px`, fontSize: tam, fontWeight: 700, letterSpacing: -tam * 0.018, whiteSpace: "nowrap", boxShadow: "0 24px 60px rgba(14,30,45,.18)" }}>
        {pensando ? (
          <span style={{ display: "inline-flex", gap: 12, height: tam * 1.15, alignItems: "center" }}>
            {[0, 1, 2].map((i) => <span key={i} style={{ width: 15, height: 15, borderRadius: 9, background: color, opacity: 0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - i * 0.9)) }} />)}
          </span>
        ) : texto}
      </div>
    </div>
  );
};

// ---------- Personas ----------
const Persona: React.FC<{ ini: string; nombre: string; cargo: string; x: number; y: number; op?: number; fondo?: string; e?: number; oscuro?: boolean }> = ({ ini, nombre, cargo, x, y, op = 1, fondo = AZUL, e = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${e})`, opacity: op, fontFamily: FUENTE, display: "flex", alignItems: "center", gap: 22, background: "#fff", borderRadius: 999, padding: "16px 44px 16px 16px", boxShadow: "0 24px 70px rgba(14,30,45,.28)", whiteSpace: "nowrap" }}>
    <div style={{ width: 96, height: 96, borderRadius: 99, background: fondo, color: "#fff", fontWeight: 800, fontSize: 38, display: "flex", alignItems: "center", justifyContent: "center" }}>{ini}</div>
    <div><div style={{ fontSize: 38, fontWeight: 800, letterSpacing: -0.8, color: TINTA }}>{nombre}</div><div style={{ fontSize: 24, fontWeight: 500, color: "#5D6875", marginTop: 2 }}>{cargo}</div></div>
  </div>
);

const MartaSabe: React.FC = () => {
  const t = useT();
  if (t < 19 || t > 29) return null;
  const q = p(t, 19.5, 0.8), ida = p(t, 25.7, 1.5, Easing.in(Easing.cubic));
  const cx = 1300 + ida * 1100, cy = 540;
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {HOJAS.map((h, i) => {
          const z = 0.475, x = 1310 + h.x * z, y = 540 + h.y * z;
          if (i === 0 || x < 760) return null;
          const l = p(t, 20.2 + i * 0.05, 0.7), corta = p(t, 25.5 + azar(i) * 0.5, 0.3, Easing.linear);
          return <g key={i} opacity={1 - corta}><line x1={1300} y1={540} x2={mix(1300, x, l)} y2={mix(540, y, l)} stroke={AZUL} strokeWidth={3.5} /><circle cx={mix(1300, x, l)} cy={mix(540, y, l)} r={9 * l} fill={AZUL} /></g>;
        })}
      </svg>
      <Persona ini="MV" nombre="Marta Vidal" cargo="Responsable de calidad" x={cx} y={cy} op={q} e={mix(0.8, 1, q)} />
    </AbsoluteFill>
  );
};

// ---------- Pantalla de Evidran con cámara propia ----------
type Cam = { x: [number, number][]; y: [number, number][]; z: [number, number][] };
/** x,y = punto de la pantalla (px de la app) que queda en el centro del marco; z = aumento */
const Pantalla: React.FC<{ w: number; h: number; cam: Cam; de: number; a: number; children: (t: number) => React.ReactNode; entra?: "sube" | "corte"; sale_?: "baja" | "corte" }> = ({ w, h, cam, de, a, children, entra = "sube", sale_ = "corte" }) => {
  const t = useT();
  if (t < de || t > a + 0.5) return null;
  const q = entra === "sube" ? p(t, de, 1.1) : p(t, de, 0.35, Easing.linear);
  const f = sale_ === "baja" ? p(t, a, 0.5, Easing.in(Easing.cubic)) : t > a + 0.4 ? 1 : 0; // en los cortes, la vieja aguanta debajo de la nueva
  const base = MARCO.w / w, z = ruta(t, cam.z) * base;
  const mx = MARCO.w / 2 / z, my = MARCO.h / 2 / z; // no enseñar fuera de la pantalla
  const cx = Math.min(w - mx, Math.max(mx, ruta(t, cam.x))), cy = Math.min(h - my, Math.max(my, ruta(t, cam.y)));
  return (
    <AbsoluteFill style={{ perspective: 2200 }}>
      <div style={{ position: "absolute", left: MARCO.x, top: MARCO.y, width: MARCO.w, height: MARCO.h, borderRadius: 20, overflow: "hidden", background: "#F7F6F2", opacity: Math.min(1, q * 1.5) * (1 - f), transform: entra === "sube" ? `translateY(${(1 - q) * 150 + f * 80}px) rotateX(${(1 - q) * 16}deg) scale(${mix(0.94, 1, q)})` : `translateY(${f * 80}px)`, boxShadow: "0 0 0 1px rgba(22,32,43,.10), 0 50px 110px rgba(22,50,90,.24), 0 12px 30px rgba(22,50,90,.10)" }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: `translate(${MARCO.w / 2 - cx * z}px, ${MARCO.h / 2 - cy * z}px) scale(${z})` }}>{children(t)}</div>
      </div>
    </AbsoluteFill>
  );
};
const Foto: React.FC<{ n: string; w: number; op?: number }> = ({ n, w, op = 1 }) => <Img src={staticFile(`anuncio15/${n}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, opacity: op }} />;
/** trozo de una captura, movible */
const Trozo: React.FC<{ n: string; w: number; r: [number, number, number, number]; st?: React.CSSProperties; rad?: number }> = ({ n, w, r, st, rad = 0 }) => (
  <div style={{ position: "absolute", left: r[0], top: r[1], width: r[2], height: r[3], overflow: "hidden", borderRadius: rad, ...st }}><Img src={staticFile(`anuncio15/${n}.png`)} style={{ position: "absolute", left: -r[0], top: -r[1], width: w }} /></div>
);
const Cursor: React.FC<{ x: [number, number][]; y: [number, number][]; clics: number[]; de: number; a: number; e?: number }> = ({ x, y, clics, de, a, e = 1 }) => {
  const t = useT();
  const op = p(t, de, 0.3) * (1 - p(t, a, 0.3));
  if (op <= 0) return null;
  const c = clics.map((k) => t - k).find((d) => d >= -0.12 && d < 0.6);
  const X = ruta(t, x), Y = ruta(t, y);
  return (
    <>
      {c !== undefined && c >= 0 && <div style={{ position: "absolute", left: X - 30, top: Y - 30, width: 60, height: 60, borderRadius: 60, border: `3px solid ${AZUL}`, transform: `scale(${mix(0.2, 1, sale(Math.min(1, c / 0.5))) * e})`, opacity: 1 - c / 0.6 }} />}
      <svg width={30 * e} height={36 * e} viewBox="0 0 30 36" style={{ position: "absolute", left: X - 3, top: Y - 2, opacity: op, transform: `scale(${c !== undefined && c < 0.12 ? 0.86 : 1})`, filter: "drop-shadow(0 3px 5px rgba(0,0,0,.35))" }}>
        <path d="M3 2v25.5l6.6-6 4.2 10 5-2.1-4.2-9.8h9z" fill="#111" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" />
      </svg>
    </>
  );
};
const Marca: React.FC<{ r: [number, number, number, number]; de: number; a?: number; rad?: number }> = ({ r, de, a = 999, rad = 10 }) => {
  const t = useT();
  const q = p(t, de, 0.55), f = p(t, a, 0.3);
  return <div style={{ position: "absolute", left: r[0], top: r[1], width: r[2], height: r[3], borderRadius: rad, boxShadow: `0 0 0 2.5px ${AZUL}, 0 0 0 9px rgba(37,99,235,.16)`, opacity: q * (1 - f), transform: `scale(${mix(1.06, 1, q)})` }} />;
};

// Lista: las hojas llegan, luego «Activas»
const Lista: React.FC = () => (
  <Pantalla w={1560} h={877} de={36.7} a={49} sale_="baja" cam={{ x: [[36, 780], [44.1, 780], [45.6, 800]], y: [[36, 438], [44.1, 438], [45.6, 462]], z: [[36, 1], [44.1, 1], [45.6, 1.48]] }}>
    {(t) => {
      const act = t >= 46.35;
      return (
        <>
          <Foto n={act ? "L-act" : "L-todas"} w={1560} />
          {act && <Foto n="L-todas" w={1560} op={1 - p(t, 46.35, 0.25, Easing.linear)} />}
          {!act && FILA_Y.map((y, i) => {
            const q = p(t, LLEGA(i) - 0.1, 0.7);
            return q < 1 ? (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: 279, top: y + 1, width: 1250, height: 66, background: "#fff" }} />
                <Trozo n="L-todas" w={1560} r={[279, y + 1, 1250, 66]} st={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)`, opacity: Math.min(1, q * 2) }} />
              </React.Fragment>
            ) : null;
          })}
          {t < LLEGA(7) && <div style={{ position: "absolute", left: 279, top: 862, width: 1250, height: 15, background: "#fff" }} />}
          <Marca r={[669, 204, 100, 32]} de={46.9} rad={9} />
          <Cursor de={44.4} a={47.4} x={[[44.4, 1050], [46.1, 722]]} y={[[44.4, 560], [46.1, 224]]} clics={[46.3]} />
        </>
      );
    }}
  </Pantalla>
);

// Entrevista: burbujas y campos salen de una sola captura
const BURB: [number, number, number, number, number][] = [[59, 190, 467, 76, 50.6], [18, 278, 467, 150, 52.6], [59, 439, 467, 100, 55.3], [18, 552, 467, 125, 56.9]];
const Entrevista: React.FC = () => (
  <Pantalla w={1360} h={860} de={49.5} a={62.2} cam={{ x: [[49.5, 340], [58.6, 340], [60, 900]], y: [[49.5, 330], [52.4, 330], [55, 360], [56.6, 500], [58.6, 500], [60, 330]], z: [[49.5, 1.72], [58.6, 1.72], [60, 1.62]] }}>
    {(t) => (
      <>
        <Foto n="W" w={1360} />
        <div style={{ position: "absolute", left: 0, top: 106, width: 541, height: 648, background: "#151D26" }} />
        {BURB.map((b, i) => {
          const q = p(t, b[4], 0.6);
          return <Trozo key={i} n="W" w={1360} r={[b[0], b[1], b[2], b[3]]} rad={10} st={{ opacity: q, transform: `translateY(${(1 - q) * 26}px) scale(${mix(0.96, 1, q)})`, transformOrigin: i % 2 ? "0 100%" : "100% 100%" }} />;
        })}
        <Marca r={[18, 552, 467, 125]} de={57.7} a={59} />
        {/* campos del documento, que se escriben después */}
        {([[619, 221, 640, 47, 59.6], [619, 296, 640, 24, 60.1], [619, 508, 640, 24, 60.5]] as const).map((c, i) => {
          const q = p(t, c[4], 0.9, Easing.inOut(Easing.quad));
          return (
            <React.Fragment key={i}>
              <div style={{ position: "absolute", left: c[0], top: c[1], width: c[2], height: c[3], background: "#fff" }} />
              <Trozo n="W" w={1360} r={[c[0], c[1], c[2], c[3]]} st={{ clipPath: `inset(0 ${(1 - q) * 100}% 0 0)` }} />
            </React.Fragment>
          );
        })}
      </>
    )}
  </Pantalla>
);

// La misma despedida; esta vez nada se mueve
const Relevo: React.FC = () => {
  const t = useT();
  const q = p(t, 63.0, 0.8), ida = p(t, 64.6, 1.1, Easing.in(Easing.cubic)), llega = p(t, 65.9, 0.9);
  return (
    <>
      <Pantalla w={1360} h={765} de={62.2} a={68} entra="corte" cam={{ x: [[62, 837]], y: [[62, 330]], z: [[62, 1.3]] }}>{() => <Foto n="N2" w={1360} />}</Pantalla>
      {t > 62.2 && t < 68 && (
        <>
          <Persona ini="MV" nombre="Marta Vidal" cargo="Responsable de calidad" x={960 + ida * 1400} y={890} op={q} e={mix(0.8, 1, q)} />
          <Persona ini="DS" nombre="Diego Soler" cargo="Nuevo responsable de calidad" x={mix(-420, 960, llega)} y={890} op={llega > 0 ? 1 - p(t, 67.55, 0.4) : 0} fondo={TEAL} />
        </>
      )}
    </>
  );
};

const TECLAS = [70.3, 70.45, 70.62, 70.75, 70.93, 71.08];
const Busqueda: React.FC = () => (
  <Pantalla w={1360} h={765} de={68} a={76.3} entra="corte" cam={{ x: [[68, 680], [69, 680], [70.1, 560], [71.6, 560], [73, 1010]], y: [[68, 380], [69, 380], [70.1, 240], [71.6, 240], [73, 510]], z: [[68, 1], [69, 1], [70.1, 1.75], [71.6, 1.75], [73, 1.9]] }}>
    {(t) => (
      <>
        {/* todas montadas para que no parpadeen al cambiar */}
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <Foto key={k} n={`B${k}`} w={1360} op={TECLAS.filter((x) => t >= x).length === k ? 1 : 0} />)}
        <Cursor de={68.5} a={70.2} x={[[68.5, 820], [69.8, 420]]} y={[[68.5, 520], [69.8, 199]]} clics={[69.95]} />
        <Marca r={[826, 440, 492, 113]} de={73.3} a={74.6} />
        <Marca r={[826, 570, 492, 58]} de={74.6} />
      </>
    )}
  </Pantalla>
);
const Aviso: React.FC = () => (
  <Pantalla w={1360} h={765} de={76.3} a={82.8} entra="corte" sale_="baja" cam={{ x: [[76.3, 680], [77.2, 680], [78.5, 960]], y: [[76.3, 380], [77.2, 380], [78.5, 260]], z: [[76.3, 1], [77.2, 1], [78.5, 1.72]] }}>
    {(t) => {
      const q = p(t, 77.0, 0.7);
      return (
        <>
          <Foto n="N" w={1360} />
          <div style={{ position: "absolute", left: 575, top: 124, width: 762, height: 160, background: "#F7F6F2" }} />
          <Trozo n="N" w={1360} r={[582, 131, 748, 147]} rad={10} st={{ opacity: q, transform: `translateY(${(1 - q) * -22}px)`, boxShadow: `0 14px 40px rgba(150,110,20,${0.22 * q})` }} />
          <Marca r={[582, 131, 748, 147]} de={79.2} />
        </>
      );
    }}
  </Pantalla>
);

const Cierre15: React.FC = () => {
  const t = useT();
  if (t < 87) return null;
  const q = p(t, 87.3, 1), w = p(t, 88.0, 0.8), u = p(t, 89, 0.8);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FUENTE }}>
      <Img src={staticFile("anuncio01/evidran-logo.svg")} style={{ width: 720, opacity: q, transform: `translateY(${(1 - q) * 36}px)` }} />
      <div style={{ marginTop: 64, fontSize: 50, fontWeight: 600, letterSpacing: -1, color: TINTA, opacity: w, transform: `translateY(${(1 - w) * 24}px)` }}>No sustituye tu criterio. Lo amplifica.</div>
      <div style={{ marginTop: 54, fontSize: 38, fontWeight: 700, color: "#fff", background: AZUL, padding: "20px 44px", borderRadius: 16, opacity: u, transform: `translateY(${(1 - u) * 24}px)` }}>evidran.com</div>
    </AbsoluteFill>
  );
};

export const Demo15: React.FC = () => {
  const t = useT();
  // La luz cuenta la historia: papel → se apaga cuando Marta se va → vuelve con Evidran
  const noche = p(t, 28.1, 1.2, Easing.inOut(Easing.quad)) * (1 - p(t, 35.9, 1.1, Easing.inOut(Easing.quad)));
  const claro = p(t, 36, 1.2);
  const fondo = interpolateColors(noche, [0, 1], [interpolateColors(claro, [0, 1], [CREMA, "#E6EEF8"]), NOCHE]);
  const demo = p(t, 38, 0.5) * (1 - p(t, 82.6, 0.4));
  const izq = { left: 110, top: 400, width: 700 } as const;
  const arriba = { left: 0, width: 1920, top: 74 } as const;
  return (
    <AbsoluteFill style={{ backgroundColor: fondo, overflow: "hidden" }}>
      <style>{fuentes}</style>
      <Audio src={staticFile("anuncio15/banda.wav")} />
      <Pared />
      {/* velo para que el titular se lea sobre las hojas */}
      <AbsoluteFill style={{ background: `linear-gradient(90deg, ${CREMA} 0%, ${CREMA} 36%, rgba(247,246,242,0) 50%)`, opacity: p(t, 5.5, 1) * (1 - p(t, 28, 0.8)) }} />

      <Titular de={0.7} a={4.8} st={izq} lineas={["Hiciste", "una *buena", "plantilla."]} tam={118} />
      <Titular de={5.4} a={11.4} st={izq} lineas={["Y cada área", "se hizo", "*la_suya."]} tam={100} />
      <Bocadillo de={12} a={18.5} x={110} y={210} quien="Auditor" texto="¿Cuántas no conformidades tenéis abiertas?" tam={54} fondo={TINTA} color="#fff" />
      <Bocadillo de={13.7} a={18.5} x={950} y={455} quien="Producción" texto="Seis." tam={52} />
      <Bocadillo de={14.6} a={18.5} x={1240} y={610} quien="Compras" texto="Nosotros, dos." tam={52} />
      <Bocadillo de={15.5} a={18.5} x={1010} y={770} quien="Laboratorio" texto="Tres… creo." tam={52} />
      <Titular de={16.2} a={18.5} st={{ left: 110, top: 520 }} lineas={["Tres áreas.", "Tres respuestas."]} tam={84} />
      <MartaSabe />
      <Titular de={19.6} a={24.2} st={izq} lineas={["Solo Marta", "sabía cuál era", "*la_buena."]} tam={92} />
      <Titular de={24.8} a={27.9} st={izq} lineas={["Y Marta", "se va", "*el_viernes."]} tam={112} />

      <Bocadillo de={29.8} a={35.6} x={330} y={330} quien="Producción" texto="¿Cómo resolvimos lo de la rebaba?" tam={62} fondo="#1F3448" color="#fff" />
      <Bocadillo de={31.6} a={35.6} x={330} y={580} quien="Calidad" texto="Eso lo llevaba Marta." tam={62} mio fondo="#F7F6F2" color="#16202C" escribe={1.4} />

      <Lista />
      <Pared encima />
      <Entrevista />
      <Relevo />
      <Busqueda />
      <Aviso />

      <Titular de={38.4} a={42.8} st={arriba} centro lineas={["Con Evidran, todo en *un_solo_sitio."]} tam={72} />
      <Bocadillo de={43.1} a={46.6} x={610} y={44} quien="" texto="¿Cuántas tenéis abiertas?" tam={50} fondo={TINTA} color="#fff" />
      <Titular de={47} a={48.9} st={arriba} centro lineas={["*Cinco. Una sola respuesta."]} tam={76} />
      <Titular de={49.9} a={54.7} st={arriba} centro lineas={["«Fue un despiste» *no_le_basta."]} tam={72} />
      <Titular de={55.2} a={62} st={arriba} centro lineas={["Pregunta hasta dar con *la_causa."]} tam={72} />
      <Titular de={62.6} a={67.7} st={arriba} centro lineas={["Marta se va. Lo que resolvió *se_queda."]} tam={72} />
      <Titular de={68.2} a={76} st={arriba} centro lineas={["Diego busca «rebaba». *Ahí_está."]} tam={72} />
      <Titular de={76.5} a={82.6} st={arriba} centro lineas={["Y si vuelve a pasar, Evidran *te_avisa."]} tam={72} />

      <Titular de={83.2} a={86.9} st={{ left: 0, width: 1920, top: 400 }} centro lineas={["Las personas cambian.", "Lo que aprende tu empresa *se_queda."]} tam={100} />
      <Cierre15 />
      <div style={{ position: "absolute", right: 210, bottom: 6, fontFamily: FUENTE, fontSize: 18, fontWeight: 500, color: "#5D6875", opacity: demo }}>Datos de una empresa de demostración</div>
    </AbsoluteFill>
  );
};
