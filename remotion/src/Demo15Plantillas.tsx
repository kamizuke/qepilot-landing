// Demo 15 · las plantillas de papel del primer acto. Cada área «se hizo la suya»: mismos datos,
// distinto orden, distinto nombre de campo, distinto programa. Datos ficticios.
import React from "react";

const LIN = "#C9C5BA";
const T: React.CSSProperties = { fontFamily: "Archivo, Arial", color: "#1C2630" };
const Celda: React.FC<{ e: string; v?: string; w?: string; h?: number; st?: React.CSSProperties; vs?: React.CSSProperties }> = ({ e, v, w = "50%", h = 46, st, vs }) => (
  <div style={{ width: w, height: h, boxSizing: "border-box", border: `1px solid ${LIN}`, margin: "0 -1px -1px 0", padding: "5px 8px", ...st }}>
    <div style={{ fontSize: 9.5, color: "#6A7480", fontWeight: 600 }}>{e}</div>
    {v && <div style={{ fontSize: 13, fontWeight: 600, marginTop: 2, ...vs }}>{v}</div>}
  </div>
);
const Fila: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ display: "flex" }}>{children}</div>;

// La buena
const Maestra: React.FC = () => (
  <div style={{ ...T, padding: 28 }}>
    <div style={{ display: "flex", border: `1px solid ${LIN}`, alignItems: "stretch", marginBottom: 14 }}>
      <div style={{ width: 88, borderRight: `1px solid ${LIN}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 17, color: "#2D5A7B" }}>RÍVORA</div>
      <div style={{ flex: 1, padding: "10px 12px", fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>Informe de no conformidad</div>
      <div style={{ width: 66, borderLeft: `1px solid ${LIN}`, padding: "8px", fontSize: 10, fontWeight: 600, lineHeight: 1.5 }}>FO-08<br />Rev. 2</div>
    </div>
    <Fila><Celda e="Nº de NC" v="004" /><Celda e="Fecha de detección" v="12/03/2026" /></Fila>
    <Fila><Celda e="Área" v="Inyección" /><Celda e="Detectado por" v="Marta Vidal" /></Fila>
    <Celda e="Descripción" w="100%" h={84} v="Rebaba en el borde de 15 embellecedores RV-410, lote 0312." />
    <Celda e="Causa raíz" w="100%" h={84} v="Sin muestra límite en el puesto. Cada uno juzga a ojo." />
    <Celda e="Acción correctiva" w="100%" h={76} v="Muestra límite y criterio en el plan de control." />
    <Fila><Celda e="Responsable" v="Andrés Pardo" /><Celda e="Plazo" v="10/04/2026" /></Fila>
    <Fila><Celda e="Eficacia" v="Comprobada" /><Celda e="Cierre" v="18/05/2026" /></Fila>
  </div>
);
// Producción: hoja de cálculo
const Hoja: React.FC<{ color?: string; cab: string[]; filas: string[][]; marca?: number }> = ({ color = "#1D7044", cab, filas, marca = -1 }) => (
  <div style={{ ...T }}>
    <div style={{ background: color, height: 34, color: "#fff", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", paddingLeft: 14 }}>Hoja1</div>
    <div style={{ display: "flex", background: "#EEF0EC", borderBottom: `1px solid ${LIN}` }}>
      {cab.map((c) => <div key={c} style={{ flex: 1, fontSize: 11, fontWeight: 800, padding: "9px 6px", borderRight: `1px solid ${LIN}` }}>{c}</div>)}
    </div>
    {Array.from({ length: 13 }).map((_, i) => (
      <div key={i} style={{ display: "flex", borderBottom: "1px solid #E2DFD6", height: 39, background: i === marca ? "#FFF07A" : undefined }}>
        {cab.map((c, k) => <div key={c} style={{ flex: 1, fontSize: 11, lineHeight: 1.15, padding: "6px", borderRight: "1px solid #E2DFD6", overflow: "hidden", color: filas[i]?.[k] === "#¿NOMBRE?" ? "#C02626" : undefined }}>{filas[i]?.[k] ?? ""}</div>)}
      </div>
    ))}
  </div>
);
const Produccion = () => (
  <Hoja cab={["Ref.", "Qué pasó", "Quién", "¿Cerrada?"]} marca={2} filas={[["P-11", "rebaba RV-410", "turno 2", "sí"], ["P-12", "parada prensa 4", "Pablo", "creo q sí"], ["P-13", "granza húmeda", "?", ""], ["P-13", "tono tapa", "Andrés", "NO"], ["", "preguntar a Marta", "", ""], ["P-15", "manómetro", "Pablo", "#¿NOMBRE?"]]} />
);
// Compras: Word con otro orden y subrayado
const Compras = () => (
  <div style={{ ...T, padding: 30, fontFamily: "Times New Roman, serif" }}>
    <div style={{ textAlign: "center", fontWeight: 700, fontSize: 19, textDecoration: "underline", marginBottom: 20 }}>PARTE DE INCIDENCIA PROVEEDOR</div>
    {[["Código incidencia:", "C-2026/07"], ["Proveedor:", "Granzas del Ebro"], ["Día:", "3 de febrero"], ["Motivo:", "Falta certificado de colada"], ["Solución:", "Se les llama"], ["Causa:", "Error humano"], ["Estado:", ""]].map(([a, b], i) => (
      <div key={a} style={{ fontSize: 16, marginBottom: 19 }}><b>{a}</b> <span style={{ background: i > 3 && i < 6 ? "#FFF07A" : undefined }}>{b}</span></div>
    ))}
    <div style={{ borderTop: "1px solid #888", marginTop: 44, paddingTop: 6, fontSize: 13 }}>Firma: ____________________</div>
  </div>
);
// Almacén: impresa y rellenada a mano
const MANO: React.CSSProperties = { fontFamily: "Bradley Hand, Noteworthy, cursive", color: "#23418C", fontWeight: 700 };
const Almacen = () => (
  <div style={{ ...T, padding: 26 }}>
    <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 14 }}>NO CONFORMIDAD ALMACÉN</div>
    <Fila><Celda e="Fecha" h={56} v="14-1" vs={{ ...MANO, fontSize: 20 }} /><Celda e="Nº" h={56} v="¿?" vs={{ ...MANO, fontSize: 20 }} /></Fila>
    <Celda e="Descripción del problema" w="100%" h={176} v="Etiqueta equivocada en el silo 2. Ya nos pasó en verano" vs={{ ...MANO, fontSize: 23, lineHeight: 1.35, marginTop: 8 }} />
    <Celda e="Qué se ha hecho" w="100%" h={120} v="Cambiada. Avisar a Marta" vs={{ ...MANO, fontSize: 23, marginTop: 8 }} />
    <Celda e="V.º B.º" w="100%" h={86} />
  </div>
);
const Laboratorio = () => (
  <Hoja color="#2F6FB0" cab={["Id", "Equipo", "Desviación", "Causa", "Vence"]} filas={[["L1", "Calibre 07", "caducado", "despiste", "10-mar"], ["L2", "Balanza", "fuera tol.", "—", "31/04"], ["L3", "Durómetro", "sin etiqueta", "despiste", ""], ["L4", "Calibre 07", "caducado", "despiste", "sept."]]} marca={3} />
);
const Montaje = () => (
  <div style={{ position: "relative" }}>
    <Maestra />
    <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: "rotate(-24deg)", border: "5px solid #C0392B", color: "#C0392B", fontFamily: "Archivo", fontWeight: 900, fontSize: 48, padding: "4px 20px", opacity: 0.72, letterSpacing: 2 }}>OBSOLETA</div>
    </div>
  </div>
);
export const PLANTILLAS: React.FC[] = [Maestra, Produccion, Compras, Almacen, Laboratorio, Montaje];
