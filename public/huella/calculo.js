// Calculadora de huella gratuita (evidran.com/huella) · cálculo.
// Módulo puro: lo usan la página (navegador) y el servidor, que repite el
// cálculo con lo que guarda. Los factores son los de la calculadora oficial
// del MITECO (factoresOficiales.js y comercializadoras.js, copiados de la app
// con tools/copiar-factores-huella.mjs). Mismas reglas que src/huellaCarbono.js
// y src/huellaOficial.js de la app: si cambian allí, cambian aquí.
import { ORIGEN, PRIMER_ANIO, ULTIMO_ANIO, SERIES, MIX_SIN_GDO, REFRIGERANTES, REFRIGERANTE_OTRO } from "./factoresOficiales.js";

export { ORIGEN, PRIMER_ANIO, ULTIMO_ANIO };

export const VEHICULOS = [
  { value: "m1", label: "Turismos (M1)" },
  { value: "n1", label: "Furgonetas y furgones (N1)" },
  { value: "n2n3", label: "Camiones (N2, N3)" },
  { value: "m2m3", label: "Autobuses (M2, M3)" },
  { value: "l1", label: "Ciclomotores (L1e, L2e)" },
  { value: "l3", label: "Motocicletas (L3e, L4e, L5e, L6e, L7e)" },
];
export const MAQUINARIA = [
  { value: "maq_industrial", label: "Maquinaria comercial, institucional e industrial" },
  { value: "maq_agricola", label: "Maquinaria agrícola" },
  { value: "maq_forestal", label: "Maquinaria forestal" },
];
export const BIOMASAS = [
  { value: "pellets", label: "Pellets", miteco: "Biomasa pellets (kg)**" },
  { value: "astillas", label: "Astillas", miteco: "Biomasa astillas (kg)**" },
  { value: "madera", label: "Leña o madera", miteco: "Biomasa madera (kg)**" },
  { value: "serrines", label: "Serrines y virutas", miteco: "Biomasa serrines virutas (kg)**" },
  { value: "cascara", label: "Cáscara de frutos secos", miteco: "Biomasa cáscara f. secos (kg)**" },
  { value: "hueso", label: "Hueso de aceituna", miteco: "Biomasa hueso aceituna (kg)**" },
  { value: "carbon_vegetal", label: "Carbón vegetal", miteco: "Carbón vegetal (kg)**" },
];
// Garantía de origen: el texto exacto del desplegable de la calculadora.
export const GDO = [
  { value: "no", label: "No", factor: null, miteco: "No" },
  { value: "renovable", label: "Sí, renovable", factor: 0, miteco: "GdO energía renovable" },
  { value: "cogeneracion", label: "Sí, cogeneración de alta eficiencia", factor: 0.302, miteco: "GdO cogeneración de alta eficiencia" },
];

// Gases de la pestaña 5 de la calculadora (fugas de climatización y frío): se
// cuenta la recarga del año, kg × PCA. Mismas reglas que src/huellaRefrigerantes.js.
export const GASES = REFRIGERANTES.map(([nombre, formula, pca]) => ({ nombre, formula, pca }));
export const GAS_OTRO = REFRIGERANTE_OTRO;
const MAX_GAS = 40;

// Combustibles: unidad (la del factor y la de la calculadora) y texto exacto
// del desplegable «Tipo de combustible». Desde 2019 la calculadora pide B7 y
// E5 en vez de gasóleo A y gasolina; hasta 2018, en fijas, «Gasolina  (l)»
// lleva dos espacios.
export const COMBUSTIBLES = {
  gas_natural: { nombre: "Gas natural", unidad: "kWh", miteco: () => "Gas natural (kWhPCS)*", ayuda: "kWh de la factura del gas" },
  gasoleo_c: { nombre: "Gasóleo C (calefacción)", unidad: "l", miteco: () => "Gasóleo C (l)" },
  gasoleo_a: {
    nombre: "Gasóleo A (diésel)",
    unidad: "l",
    miteco: (anio, uso) => (anio >= 2019 ? "B7 (l)" : uso === "fija" ? "Gasóleo A (l)" : "Gasóleo (l)"),
  },
  gasolina: {
    nombre: "Gasolina",
    unidad: "l",
    miteco: (anio, uso) => (anio >= 2019 ? "E5 (l)" : uso === "fija" ? "Gasolina  (l)" : "Gasolina (l)"),
  },
  gasoleo_b: { nombre: "Gasóleo B (agrícola)", unidad: "l", miteco: () => "Gasóleo B (l)" },
  glp: { nombre: "GLP (autogás)", unidad: "l", miteco: () => "LPG (l)" },
  propano: { nombre: "Propano", unidad: "kg", miteco: () => "Gas propano (kg)", ayuda: "kg (capacidad de las bombonas)" },
  butano: { nombre: "Butano", unidad: "kg", miteco: () => "Gas butano (kg)", ayuda: "kg (capacidad de las bombonas)" },
  gnc: { nombre: "Gas natural comprimido (GNC)", unidad: "kg", miteco: () => "CNG (kg)" },
  fueloleo: { nombre: "Fuelóleo", unidad: "l", miteco: () => "Fuelóleo (l)" },
  biomasa: {
    nombre: "Biomasa",
    unidad: "kg",
    miteco: (_a, _u, detalle) => BIOMASAS.find((b) => b.value === detalle)?.miteco || "Biomasa (kg)**",
  },
};

// Qué combustibles se ofrecen en cada bloque (solo combinaciones que la
// calculadora oficial tiene).
export const BLOQUES = {
  fijas: ["gas_natural", "gasoleo_c", "propano", "butano", "glp", "fueloleo", "gasoleo_a", "biomasa"],
  vehiculos: ["gasoleo_a", "gasolina", "glp", "gnc"],
  maquinaria: ["gasoleo_a", "gasoleo_b", "gasolina"],
};

export const PESTANAS = {
  fijas: {
    pestana: "3. Consumo de combustibles en instalaciones fijas",
    apartado: "A. Instalaciones no sujetas a la Ley 1/2005",
    columnas: ["Tipo de combustible", "Cantidad"],
  },
  vehiculos: {
    pestana: "4. Consumo de combustibles en vehículos y maquinaria",
    apartado: "A. Transporte por carretera · opción A.1 (cantidad de combustible)",
    columnas: ["Categoría de vehículo", "Tipo de combustible", "Cantidad"],
  },
  maquinaria: {
    pestana: "4. Consumo de combustibles en vehículos y maquinaria",
    apartado: "C. Funcionamiento de maquinaria",
    columnas: ["Tipo de maquinaria", "Tipo de combustible", "Cantidad"],
  },
  // La pestaña 5 tiene la fórmula y el PCA del gas (columnas G y H) calculados
  // y bloqueados entre lo que se rellena: dos bloques, para no pegar encima.
  fugas: {
    pestana: "5. Emisiones fugitivas",
    apartado: "A. Equipos de climatización / refrigeración · columna F",
    columnas: ["Nombre del gas o de la mezcla"],
    pegarEn: "Pega en la columna F de la primera fila libre. La fórmula y el PCA (columnas G y H) los pone la calculadora.",
  },
  fugas_recarga: {
    pestana: "5. Emisiones fugitivas",
    apartado: "A. Equipos de climatización / refrigeración · columnas I a M",
    columnas: ["Otros gases: nombre", "Otros gases: PCA", "Tipo de equipo", "Capacidad equipo (kg)", "Recarga equipo (kg)"],
    pegarEn: "Pega en la columna I de esas mismas filas. El tipo de equipo y la capacidad son opcionales: rellénalos allí si los tienes.",
  },
  electricidad: {
    pestana: "8. Electricidad y otras energías",
    apartado: "A. Consumo eléctrico en edificios",
    columnas: ["Comercializadora", "¿Se dispone de Garantía de Origen?", "Dato de consumo (kWh)"],
  },
};

const AMBITO = {
  fijas: "los combustibles de las instalaciones",
  vehiculos: "los vehículos",
  maquinaria: "la maquinaria",
  fugas: "las fugas de gases refrigerantes",
  electricidad: "la electricidad comprada",
};

/** Factor oficial (kg CO₂e por unidad) de un año, o null si no existe. */
export function factorOficial(anio, combustible, uso) {
  const s = SERIES.find((x) => x[0] === combustible && x[1] === uso);
  const v = s ? s[2][anio - PRIMER_ANIO] : null;
  return v == null ? null : v;
}

const claveGas = (s) => String(s || "").toUpperCase().replace(/[\s_-]/g, "");

/**
 * El gas de la lista oficial que corresponde a lo escrito («r410a» → R-410A;
 * «R-134a» → HFC-134a, que es como lo llama la calculadora), o null.
 */
export function gasOficial(texto) {
  const k = claveGas(texto);
  if (!k) return null;
  return GASES.find((g) => claveGas(g.nombre) === k)
    || GASES.find((g) => claveGas(g.nombre.replace(/^H?C?FC-/, "R-")) === k)
    || null;
}

/** Categorías (vehículos) o tipos (maquinaria) que la calculadora tiene para un combustible. */
export function usosDe(combustible, bloque) {
  const lista = bloque === "vehiculos" ? VEHICULOS : bloque === "maquinaria" ? MAQUINARIA : [];
  return lista.filter((u) => SERIES.some((s) => s[0] === combustible && s[1] === u.value));
}

/** Comercializadoras del año (nombre exacto de la calculadora) o []. */
export function comercializadorasDe(anio, todas) {
  return (todas && todas[String(anio)]) || [];
}

function numero(v) {
  const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n < 1e10 ? n : null;
}

/**
 * Calcula la huella de un año.
 * entrada = { anio, fijas: [{combustible, cantidad, detalle?, aprox?}],
 *   vehiculos: [{combustible, categoria, cantidad, aprox?}],
 *   maquinaria: [{combustible, tipo, cantidad, aprox?}],
 *   fugas: [{gas, nombre?, pca?, kg, aprox?}] (gas = nombre oficial u «Otro», con su nombre y su PCA),
 *   electricidad: [{comercializadora, gdo, kwh, aprox?}] }
 * Devuelve kg CO₂e; las filas a cero o vacías se ignoran. `faltan` son las filas
 * empezadas que no han podido entrar en la cifra ({que, texto}): con alguna, el
 * resultado es parcial y hay que decirlo. `avisos` son notas que no quitan nada.
 */
// «acciona comercializadora b2c, s.l.» y «ACCIONA COMERCIALIZADORA B2C, S.L.» son
// la misma: se compara sin mayúsculas, tildes, espacios ni signos.
const clave = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
function buscarComercializadora(lista, nombre) {
  const buscada = clave(nombre);
  return buscada ? lista.find((x) => x[0] === nombre) || lista.find((x) => clave(x[0]) === buscada) : undefined;
}

export function calcular(entrada, comercializadoras) {
  const anio = Number(entrada?.anio);
  const partidas = [];
  const avisos = [];
  const faltan = [];
  const falta = (que, porQue) => faltan.push({ que, texto: `${que}: ${porQue}` });
  if (!(anio >= PRIMER_ANIO && anio <= ULTIMO_ANIO)) {
    return { anio, partidas, avisos: [`Elige un año entre ${PRIMER_ANIO} y ${ULTIMO_ANIO}.`], faltan, parcial: false, a1: 0, a2: 0, total: 0, aproximado: false };
  }
  const anadir = (bloque, fila, uso, etiqueta, celdas) => {
    const c = COMBUSTIBLES[fila.combustible];
    const cantidad = numero(fila.cantidad);
    if (!c || !cantidad) return;
    const clave = fila.combustible === "biomasa" ? fila.detalle : uso;
    const factor = factorOficial(anio, fila.combustible, clave);
    if (factor == null) {
      falta(`${c.nombre}${etiqueta ? ` en ${etiqueta.toLowerCase()}` : ""} (${cuanto(cantidad, c.unidad)})`, `la calculadora oficial no tiene factor para ${anio}.`);
      return;
    }
    partidas.push({
      bloque,
      alcance: 1,
      etiqueta: c.nombre + (etiqueta ? ` · ${etiqueta}` : ""),
      cantidad,
      unidad: c.unidad,
      factor,
      procedencia: `Factor del MITECO para ${anio}`,
      ...(fila.combustible === "biomasa" ? { nota: NOTA_BIOMASA } : {}),
      kg: cantidad * factor,
      aprox: !!fila.aprox,
      combustible: fila.combustible,
      celdas: [...celdas, c.miteco(anio, uso, fila.detalle)],
    });
  };
  for (const f of entrada.fijas || []) {
    if (f.combustible === "biomasa" && !BIOMASAS.some((b) => b.value === f.detalle)) {
      if (numero(f.cantidad)) falta(`Biomasa (${cuanto(numero(f.cantidad), "kg")})`, "elige el tipo (pellets, astillas…).");
      continue;
    }
    const bio = BIOMASAS.find((b) => b.value === f.detalle);
    anadir("fijas", f, "fija", f.combustible === "biomasa" ? bio.label : "", []);
  }
  for (const v of entrada.vehiculos || []) {
    const cat = VEHICULOS.find((x) => x.value === v.categoria);
    if (!cat) {
      if (numero(v.cantidad)) falta(`Vehículos (${cuanto(numero(v.cantidad), COMBUSTIBLES[v.combustible]?.unidad || "")})`, "elige la categoría.");
      continue;
    }
    anadir("vehiculos", v, cat.value, cat.label, [cat.label]);
  }
  for (const m of entrada.maquinaria || []) {
    const tipo = MAQUINARIA.find((x) => x.value === m.tipo) || MAQUINARIA[0];
    anadir("maquinaria", m, tipo.value, tipo.label, [tipo.label]);
  }
  for (const f of entrada.fugas || []) {
    const kg = numero(f.kg);
    const otro = f.gas === GAS_OTRO;
    // Un «otro» que en realidad está en la lista cuenta como el oficial.
    const oficial = gasOficial(otro ? f.nombre : f.gas);
    const nombre = oficial ? oficial.nombre : String(f.nombre || "").replace(/\s+/g, " ").trim().slice(0, MAX_GAS);
    if (!kg) {
      if (f.gas) falta(nombre || "Gas refrigerante", "escribe los kg recargados, o quita la fila si no se recargó nada.");
      continue;
    }
    if (!oficial && !otro) {
      falta(`Gas refrigerante (${cuanto(kg, "kg")})`, "elige el gas.");
      continue;
    }
    if (!oficial && !nombre) {
      falta(`Gas refrigerante (${cuanto(kg, "kg")})`, "escribe el nombre del gas.");
      continue;
    }
    const pca = oficial ? oficial.pca : numero(f.pca);
    if (!pca) {
      falta(`${nombre} (${cuanto(kg, "kg")})`, "escribe su PCA (viene en la ficha técnica del gas).");
      continue;
    }
    partidas.push({
      bloque: "fugas",
      alcance: 1,
      etiqueta: `Fugas de ${nombre}`,
      cantidad: kg,
      unidad: "kg",
      factor: pca,
      procedencia: oficial ? "PCA de la lista del MITECO" : "PCA escrito por ti",
      kg: kg * pca,
      aprox: !!f.aprox,
      celdas: oficial ? [oficial.nombre, "", ""] : [GAS_OTRO, nombre, numeroExcel(pca)],
    });
  }
  const lista = comercializadorasDe(anio, comercializadoras);
  for (const e of entrada.electricidad || []) {
    const kwh = numero(e.kwh);
    const gdo = GDO.find((g) => g.value === e.gdo) || GDO[0];
    if (!kwh) {
      const contrato = String(e.comercializadora || "").trim();
      if (contrato || gdo.factor != null) falta(contrato ? `Electricidad de ${contrato}` : "Electricidad", "escribe los kWh del año.");
      continue;
    }
    const encontrada = buscarComercializadora(lista, e.comercializadora);
    const nombre = encontrada ? encontrada[0] : "Otras";
    let factor;
    let origen;
    let procedencia;
    if (gdo.factor != null) {
      factor = gdo.factor;
      origen = gdo.label;
      procedencia = "Factor del MITECO para esta garantía de origen";
    } else if (encontrada) {
      factor = encontrada[1];
      origen = nombre;
      procedencia = `Factor de esta comercializadora en ${anio}, según el MITECO`;
    } else {
      factor = MIX_SIN_GDO[String(anio)];
      origen = "mix sin garantía de origen";
      procedencia = `Mix sin garantía de origen de ${anio}, según el MITECO`;
      if (e.comercializadora) avisos.push(`«${e.comercializadora}» no está en la lista de ${anio}: se usa «Otras».`);
    }
    partidas.push({
      bloque: "electricidad",
      alcance: 2,
      etiqueta: `Electricidad · ${origen}`,
      cantidad: kwh,
      unidad: "kWh",
      factor,
      procedencia,
      kg: kwh * factor,
      aprox: !!e.aprox,
      celdas: [nombre, gdo.miteco],
      gdo: gdo.value,
      nota: notaGdo(gdo.value),
    });
  }
  avisos.push(...repetidas(partidas), ...igualQueLaLuz(partidas));
  const a1 = partidas.filter((p) => p.alcance === 1).reduce((s, p) => s + p.kg, 0);
  const a2 = partidas.filter((p) => p.alcance === 2).reduce((s, p) => s + p.kg, 0);
  return {
    anio, partidas, avisos, faltan, parcial: faltan.length > 0, a1, a2, total: a1 + a2,
    aproximado: partidas.some((p) => p.aprox),
    todoAproximado: partidas.length > 0 && partidas.every((p) => p.aprox),
  };
}

/** Por qué la luz con garantía de origen lleva ese factor, y qué guardar para demostrarlo. */
function notaGdo(gdo) {
  if (gdo === "renovable") return "Cuenta 0 porque la comercializadora garantiza que esta electricidad es renovable (garantía de origen). Guarda el certificado de garantía de origen: es lo que pedirá un auditor o un cliente.";
  if (gdo === "cogeneracion") return "Lleva el factor de la cogeneración de alta eficiencia porque la comercializadora lo garantiza (garantía de origen). Guarda el certificado de garantía de origen: es lo que pedirá un auditor o un cliente.";
  return null;
}

/** «Los consumos son aproximados.» si lo son todos; «Parte de…» si solo algunos. */
export function notaAproximado(r, palabra = "aproximados") {
  if (r.todoAproximado) return `Los consumos son ${palabra}.`;
  return r.aproximado ? `Parte de los consumos son ${palabra}.` : "";
}

// Nota ** de la pestaña 3 de la calculadora oficial: su factor de biomasa
// solo lleva CH₄ y N₂O.
export const NOTA_BIOMASA =
  "El CO₂ de la biomasa no se suma: el MITECO lo considera neutro por ser de origen biogénico. Esta cifra es el metano y el óxido nitroso de su combustión.";

const DONDE = { fijas: "instalaciones", vehiculos: "vehículos", maquinaria: "maquinaria" };

/**
 * El mismo combustible con la misma cantidad en dos filas (p. ej. 281.520 l de
 * gasóleo en instalaciones y en vehículos): casi siempre es contarlo dos veces.
 * No quita nada; solo avisa.
 */
function repetidas(partidas) {
  const grupos = new Map();
  for (const p of partidas) {
    if (!p.combustible) continue;
    const k = `${p.combustible}|${p.cantidad}`;
    grupos.set(k, [...(grupos.get(k) || []), p]);
  }
  return [...grupos.values()]
    .filter((g) => g.length > 1)
    .map((g) => {
      const sitios = [...new Set(g.map((p) => DONDE[p.bloque]))];
      const donde = sitios.length > 1 ? `en ${sitios.join(" y en ")}` : `${g.length} veces en ${sitios[0]}`;
      const nombre = COMBUSTIBLES[g[0].combustible].nombre;
      return `Has puesto ${cuanto(g[0].cantidad, g[0].unidad)} de ${nombre[0].toLowerCase() + nombre.slice(1)} ${donde}. Si es el mismo consumo, déjalo en un solo sitio para no contarlo dos veces.`;
    });
}

/**
 * Un combustible en kWh con la misma cifra que la luz (4 dic 2026: un hotel
 * puso 27.201 kWh en gas natural y en electricidad). Son facturas distintas:
 * casi siempre es la cifra de una copiada en la otra.
 */
function igualQueLaLuz(partidas) {
  const luz = new Set(partidas.filter((p) => p.bloque === "electricidad").map((p) => p.cantidad));
  const vistos = new Set();
  const avisos = [];
  for (const p of partidas) {
    if (!p.combustible || p.unidad !== "kWh" || !luz.has(p.cantidad) || vistos.has(`${p.combustible}|${p.cantidad}`)) continue;
    vistos.add(`${p.combustible}|${p.cantidad}`);
    const nombre = COMBUSTIBLES[p.combustible].nombre;
    avisos.push(`Has puesto ${cuanto(p.cantidad, p.unidad)} en ${nombre[0].toLowerCase() + nombre.slice(1)} y en electricidad. Son facturas distintas: comprueba que no has copiado la cifra de una en la otra.`);
  }
  return avisos;
}

/** «3 kg» · «100.800 kWh» */
function cuanto(cantidad, unidad) {
  return `${cantidad.toLocaleString("es-ES")} ${unidad}`.trim();
}

/** Cómo sale la cifra de una partida: «3 kg × PCA 2256 = 6,768 t CO₂e». */
export function operacion(p) {
  const fac = p.factor.toLocaleString("es-ES", { maximumFractionDigits: 7 });
  const t = (p.kg / 1000).toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return `${cuanto(p.cantidad, p.unidad)} × ${p.bloque === "fugas" ? `PCA ${fac}` : `${fac} kg CO₂e/${p.unidad}`} = ${t} t CO₂e`;
}

/** Lo que no entra en un resultado parcial, para una frase: «R-454B (3 kg), biomasa…». */
export function queFalta(r) {
  return r.faltan.map((f) => f.que).join(", ");
}

// --- Lo que va en el informe ---

/** Toneladas con coma: 47,2 · 0,85 */
// Por debajo de 0,01 t (10 kg) dos decimales darían «0,00»: se muestran las cifras
// que hagan falta para que se vea (4 kg → «0,004»).
export function toneladas(kg) {
  const t = kg / 1000;
  const decimales = t <= 0 || t >= 1 ? 1 : t >= 0.01 ? 2 : Math.min(6, -Math.floor(Math.log10(t)));
  return t.toLocaleString("es-ES", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
}

export function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

/** «32 %» · «menos del 1 %» (un 0 % con ahorro real parecería que no hace nada). */
export function porcentajeTexto(parte, total) {
  const p = porcentaje(parte, total);
  return p === 0 && parte > 0 ? "menos del 1 %" : `${p} %`;
}

/** Peso de cada bloque (fijas, vehículos, maquinaria, electricidad), de mayor a menor. */
export function porBloque(r) {
  const m = new Map();
  for (const p of r.partidas) m.set(p.bloque, (m.get(p.bloque) || 0) + p.kg);
  return [...m.entries()].map(([bloque, kg]) => ({ bloque, ambito: AMBITO[bloque], kg })).sort((a, b) => b.kg - a.kg);
}

function clonar(e) {
  return JSON.parse(JSON.stringify(e || {}));
}

/**
 * Escenarios «qué pasa si», calculados con los mismos factores. Solo los que
 * cambian algo. Sin euros: solo toneladas.
 */
export function simular(entrada, comercializadoras) {
  const base = calcular(entrada, comercializadoras);
  const escenarios = [];
  const probar = (titulo, descripcion, cambiar) => {
    const e = clonar(entrada);
    cambiar(e);
    const r = calcular(e, comercializadoras);
    const ahorro = base.total - r.total;
    if (ahorro > 0.5) escenarios.push({ titulo, descripcion, total: r.total, ahorro, pct: porcentaje(ahorro, base.total), pctTexto: porcentajeTexto(ahorro, base.total) });
  };
  probar(
    "Electricidad con garantía de origen renovable",
    "Contratar la luz con garantía de origen renovable. En la calculadora del MITECO cuenta como 0 kg por kWh.",
    (e) => (e.electricidad || []).forEach((x) => {
      if (x.gdo !== "cogeneracion") x.gdo = "renovable";
    })
  );
  probar(
    "Un 10 % menos de combustible en vehículos",
    "Por ejemplo, con rutas mejor planificadas o conducción eficiente.",
    (e) => (e.vehiculos || []).forEach((x) => (x.cantidad = (numero(x.cantidad) || 0) * 0.9))
  );
  probar(
    "Un 10 % menos de combustible en maquinaria",
    "Por ejemplo, con mantenimiento de motores y menos tiempo al ralentí.",
    (e) => (e.maquinaria || []).forEach((x) => (x.cantidad = (numero(x.cantidad) || 0) * 0.9))
  );
  probar(
    "Un 10 % menos de combustible en instalaciones",
    "Por ejemplo, con mantenimiento de quemadores, aislamiento o recuperación de calor.",
    (e) => (e.fijas || []).forEach((x) => (x.cantidad = (numero(x.cantidad) || 0) * 0.9))
  );
  return { base, escenarios };
}

/** Objetivo ambiental (ISO 14001, 6.2) sobre la fuente principal. */
export function objetivo(r, pct = 15, anioMeta = r.anio + 2) {
  const principal = porBloque(r)[0];
  if (!principal) return null;
  const p = Math.min(90, Math.max(1, Math.round(Number(pct) || 15)));
  const meta = principal.kg * (1 - p / 100);
  return {
    pct: p,
    anioMeta,
    ambito: principal.ambito,
    texto: `Reducir un ${p} % las emisiones de ${principal.ambito} en ${anioMeta} respecto a ${r.anio} (de ${toneladas(principal.kg)} t CO₂e a ${toneladas(meta)} t CO₂e).`,
    indicador: `t CO₂e al año de ${principal.ambito}, calculadas con los factores de la calculadora del MITECO.`,
    partida: `${toneladas(principal.kg)} t CO₂e en ${r.anio}.${r.parcial ? ` Provisional: el cálculo no incluye ${queFalta(r)}.` : ""}`,
    seguimiento: "Recalcular cada año con los consumos de las facturas y comparar con la meta.",
  };
}

/** «v17, 7 de mayo de 2026» */
export function versionFactores() {
  const f = new Date(`${ORIGEN.fecha}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
  return `${ORIGEN.version}, ${f}`;
}

/** Párrafo para cuestionarios de clientes o la memoria de sostenibilidad. */
export function textoCuestionario(r, empresa) {
  const principal = porBloque(r)[0];
  const quien = empresa ? empresa : "La empresa";
  const partes = [
    `${quien} ha calculado su huella de carbono de ${r.anio} para los alcances 1 y 2 con los factores de emisión de la calculadora de huella de carbono de organización del MITECO (${versionFactores()}).`,
    `${r.parcial ? "Resultado parcial" : "Resultado"}: ${toneladas(r.total)} t CO₂e (alcance 1: ${toneladas(r.a1)} t; alcance 2: ${toneladas(r.a2)} t).`,
  ];
  if (r.parcial) partes.push(`Esta cifra no incluye ${queFalta(r)}, pendiente de completar.`);
  if (principal && principal.kg > 0) {
    const pct = porcentaje(principal.kg, r.total);
    partes.push(principal.kg === r.total ? `Todo procede de ${principal.ambito}.` : `La mayor parte procede de ${principal.ambito} (${pct} % del total).`);
  }
  // Solo se afirma la garantía de origen si la persona la ha marcado: una
  // comercializadora con factor 0 sin garantía marcada también da 0 (10 dic).
  const luz = r.partidas.filter((p) => p.bloque === "electricidad");
  if (luz.length && r.a2 === 0) {
    const conGdo = luz.filter((p) => p.gdo === "renovable").length;
    partes.push(
      conGdo === luz.length
        ? "El alcance 2 es 0 porque la electricidad tiene garantía de origen renovable."
        : conGdo
          ? `El alcance 2 es 0: parte de la electricidad tiene garantía de origen renovable y el resto es de una comercializadora con factor 0 en ${r.anio}, según el MITECO.`
          : `El alcance 2 es 0 porque el MITECO da factor 0 a la comercializadora de la electricidad en ${r.anio}.`
    );
  }
  const aprox = notaAproximado(r, "estimaciones");
  if (aprox) partes.push(aprox);
  partes.push("No incluye el alcance 3 (emisiones indirectas de la cadena de valor).");
  return partes.join(" ");
}

/** Número para pegar en un Excel en español: coma decimal, sin miles. */
// Sin redondear a dos decimales: 0,125 kg de refrigerante tiene que llegar como
// 0,125 a la calculadora oficial. Seis decimales quitan solo el ruido de la coma flotante.
export function numeroExcel(n) {
  return String(Math.round(n * 1e6) / 1e6).replace(".", ",");
}

/** Filas para la calculadora oficial, agrupadas por pestaña y tipo. */
export function tablasMiteco(r) {
  const orden = ["fijas", "vehiculos", "maquinaria", "fugas", "fugas_recarga", "electricidad"];
  const celdasDe = (bloque, g) => {
    if (bloque === "fugas") return [g.celdas[0]];
    if (bloque === "fugas_recarga") return [g.celdas[1], g.celdas[2], "", "", numeroExcel(g.cantidad)];
    return [...g.celdas, numeroExcel(g.cantidad)];
  };
  return orden
    .map((bloque) => {
      const grupos = new Map();
      const origen = bloque === "fugas_recarga" ? "fugas" : bloque;
      for (const p of r.partidas.filter((x) => x.bloque === origen)) {
        const clave = p.celdas.join("|");
        grupos.set(clave, { celdas: p.celdas, cantidad: (grupos.get(clave)?.cantidad || 0) + p.cantidad });
      }
      return { ...PESTANAS[bloque], bloque, filas: [...grupos.values()].map((g) => celdasDe(bloque, g)) };
    })
    .filter((t) => t.filas.length);
}

/** Valida y limpia lo que llega del navegador antes de guardarlo. */
export function limpiarEntrada(e) {
  const anio = Number(e?.anio);
  if (!(anio >= PRIMER_ANIO && anio <= ULTIMO_ANIO)) return null;
  const filas = (lista, campos, max = 30) =>
    (Array.isArray(lista) ? lista : []).slice(0, max).map((f) => {
      const o = {};
      for (const k of campos) {
        if (k === "aprox") o.aprox = !!f?.aprox;
        else if (k === "cantidad" || k === "kwh" || k === "kg" || k === "pca") o[k] = numero(f?.[k]) ?? 0;
        else o[k] = typeof f?.[k] === "string" ? f[k].slice(0, 160) : null;
      }
      return o;
    });
  return {
    anio,
    fijas: filas(e.fijas, ["combustible", "cantidad", "detalle", "aprox"]),
    vehiculos: filas(e.vehiculos, ["combustible", "categoria", "cantidad", "aprox"]),
    maquinaria: filas(e.maquinaria, ["combustible", "tipo", "cantidad", "aprox"]),
    fugas: filas(e.fugas, ["gas", "nombre", "pca", "kg", "aprox"]),
    electricidad: filas(e.electricidad, ["comercializadora", "gdo", "kwh", "aprox"]),
  };
}
