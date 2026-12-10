// Pruebas de la calculadora de huella gratuita. Ejecutar: npm test
import { test } from "node:test";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { calcular, simular, objetivo, textoCuestionario, tablasMiteco, limpiarEntrada, toneladas, gasOficial, operacion, notaAproximado, numeroExcel } from "../public/huella/calculo.js";
import { COMERCIALIZADORAS } from "../public/huella/comercializadoras.js";
import { crearCalculadora, correoInforme, hashToken, limpiar, limpiarBorrador, borradorConDatos, enviarAvisoAnual } from "../api/huella/_acciones.js";
import { montarMensaje } from "../api/agenda/_correo.js";
import { ULTIMO_ANIO } from "../public/huella/calculo.js";
import { crearDatosHuellaMemoria } from "../tools/huella-memoria.mjs";

// Caso validado en la app contra la calculadora oficial (47,24 t en el Excel del MITECO).
const CASO = {
  anio: 2025,
  fijas: [{ combustible: "gas_natural", cantidad: 100800 }],
  vehiculos: [{ combustible: "gasoleo_a", categoria: "n1", cantidad: 2500 }],
  electricidad: [{ comercializadora: "IBERDROLA CLIENTES, S.A.U.", gdo: "no", kwh: 90000 }],
};

test("el cálculo da lo mismo que la app y que la calculadora del MITECO", () => {
  const r = calcular(CASO, COMERCIALIZADORAS);
  assert.equal(toneladas(r.total), "47,2");
  assert.equal(toneladas(r.a1), "24,7");
  assert.equal(toneladas(r.a2), "22,6");
  // Factores por gases (CO₂ + CH₄ + N₂O con su PCA), como la calculadora
  // oficial: 47.244,3 kg, lo mismo que dio el Excel del MITECO (47,24 t).
  // Con la tabla redondeada (0,182 y 2,505) salían 47.198 kg (QA-091).
  assert.deepEqual(r.partidas.map((p) => p.factor), [0.1824464, 2.5054667, 0.251]);
  assert.equal(Math.round(r.total * 10) / 10, 47244.3);
  assert.deepEqual(tablasMiteco(r).map((t) => t.filas), [
    [["Gas natural (kWhPCS)*", "100800"]],
    [["Furgonetas y furgones (N1)", "B7 (l)", "2500"]],
    [["IBERDROLA CLIENTES, S.A.U.", "No", "90000"]],
  ]);
});

test("refrigerantes: kg × PCA en alcance 1, igual que la app y la pestaña 5 del MITECO", () => {
  const r = calcular({ ...CASO, fugas: [
    { gas: "R-410A", kg: 3 },
    { gas: "Otro", nombre: "R-454B", pca: 466, kg: 1.5 },
  ] }, COMERCIALIZADORAS);
  assert.equal(toneladas(r.total), "54,7");
  assert.equal(toneladas(r.a1), "32,1");
  assert.equal(toneladas(r.a2), "22,6");
  const fugas = r.partidas.filter((p) => p.bloque === "fugas");
  assert.deepEqual(fugas.map((p) => [p.etiqueta, p.kg]), [["Fugas de R-410A", 6768], ["Fugas de R-454B", 699]]);
  const tablas = tablasMiteco(r);
  assert.deepEqual(tablas.find((t) => t.bloque === "fugas").filas, [["R-410A"], ["Otro"]]);
  assert.deepEqual(tablas.find((t) => t.bloque === "fugas_recarga").filas, [
    ["", "", "", "", "3"],
    ["R-454B", "466", "", "", "1,5"],
  ]);
  assert.deepEqual(tablas.map((t) => t.bloque), ["fijas", "vehiculos", "fugas", "fugas_recarga", "electricidad"]);
});

test("refrigerantes: nombres reconocidos, avisos y lo que se guarda", () => {
  assert.equal(gasOficial("r410a").nombre, "R-410A");
  assert.equal(gasOficial("R-134a").nombre, "HFC-134a");
  assert.equal(gasOficial("R-454B"), null);
  // Un «otro» que está en la lista usa el PCA oficial, no el escrito.
  const oficial = calcular({ anio: 2025, fugas: [{ gas: "Otro", nombre: "r 410 a", pca: 1, kg: 1 }] }, COMERCIALIZADORAS);
  assert.deepEqual(oficial.partidas.map((p) => [p.etiqueta, p.factor]), [["Fugas de R-410A", 2256]]);
  const sinDatos = calcular({ anio: 2025, fugas: [
    { gas: "", kg: 2 },
    { gas: "Otro", nombre: "", pca: 466, kg: 2 },
    { gas: "Otro", nombre: "R-454B", kg: 2 },
    { gas: "R-410A", kg: 0 },
  ] }, COMERCIALIZADORAS);
  assert.equal(sinDatos.partidas.length, 0);
  assert.equal(sinDatos.parcial, true);
  assert.equal(sinDatos.faltan.length, 4);
  assert.equal(sinDatos.faltan[2].que, "R-454B (2 kg)");
  assert.match(sinDatos.faltan[2].texto, /R-454B \(2 kg\): escribe su PCA/);
  assert.match(sinDatos.faltan[3].texto, /R-410A: escribe los kg/);
  const limpia = limpiarEntrada({ anio: 2025, fugas: [{ gas: "Otro", nombre: "R-454B", pca: "466", kg: "1,5", aprox: 1, intruso: "x" }] });
  assert.deepEqual(limpia.fugas, [{ gas: "Otro", nombre: "R-454B", pca: 466, kg: 1.5, aprox: true }]);
  // Los cálculos guardados antes de añadir los refrigerantes siguen dando lo mismo.
  assert.equal(toneladas(calcular(CASO, COMERCIALIZADORAS).total), "47,2");
});

test("garantía de origen, comercializadora desconocida, biomasa y años", () => {
  const renovable = calcular({ ...CASO, electricidad: [{ ...CASO.electricidad[0], gdo: "renovable" }] }, COMERCIALIZADORAS);
  assert.equal(renovable.a2, 0);
  const otra = calcular({ anio: 2025, electricidad: [{ comercializadora: "Inventada SL", gdo: "no", kwh: 1000 }] }, COMERCIALIZADORAS);
  assert.equal(otra.partidas[0].factor, 0.258);
  assert.match(otra.avisos[0], /no está en la lista/);
  // Usar «Otras» es una nota, no un resultado incompleto.
  assert.equal(otra.parcial, false);
  const bio = calcular({ anio: 2025, fijas: [{ combustible: "biomasa", cantidad: 1000 }] }, COMERCIALIZADORAS);
  assert.equal(bio.partidas.length, 0);
  assert.match(bio.faltan[0].texto, /Biomasa \(1000 kg\): elige el tipo/);
  const bio2 = calcular({ anio: 2025, fijas: [{ combustible: "biomasa", detalle: "pellets", cantidad: 1000 }] }, COMERCIALIZADORAS);
  assert.equal(bio2.partidas[0].celdas[0], "Biomasa pellets (kg)**");
  assert.equal(calcular({ anio: 2018, vehiculos: [{ combustible: "gasoleo_a", categoria: "n1", cantidad: 1 }] }, COMERCIALIZADORAS).partidas[0].celdas[1], "Gasóleo (l)");
  assert.equal(calcular({ ...CASO, anio: 2030 }, COMERCIALIZADORAS).partidas.length, 0);
  assert.equal(calcular({ ...CASO, fijas: [{ combustible: "gas_natural", cantidad: 1000, aprox: true }] }, COMERCIALIZADORAS).aproximado, true);
});

test("resultado parcial: se dice en el objetivo, en el texto para clientes y en los correos", () => {
  const completo = calcular(CASO, COMERCIALIZADORAS);
  assert.equal(completo.parcial, false);
  assert.deepEqual(completo.faltan, []);
  assert.doesNotMatch(textoCuestionario(completo, "Metal SL"), /parcial/);
  assert.doesNotMatch(objetivo(completo, 20).partida, /Provisional/);
  // Filas sin empezar (las que trae la pantalla de serie): no falta nada.
  const vacias = calcular({ ...CASO, fijas: [...CASO.fijas, { combustible: "gas_natural", cantidad: 0 }], electricidad: [...CASO.electricidad, { comercializadora: "", gdo: "no", kwh: 0 }], fugas: [{ gas: "", kg: 0 }] }, COMERCIALIZADORAS);
  assert.equal(vacias.parcial, false);

  const r = calcular({ ...CASO, fugas: [{ gas: "R-410A", kg: 3 }, { gas: "Otro", nombre: "R-454B", kg: 1.5 }] }, COMERCIALIZADORAS);
  assert.equal(r.parcial, true);
  assert.equal(toneladas(r.total), "54,0");
  const t = textoCuestionario(r, "Metal SL");
  assert.match(t, /Resultado parcial: 54,0 t CO₂e/);
  assert.match(t, /no incluye R-454B \(1,5 kg\)/);
  assert.match(objetivo(r, 20).partida, /Provisional: el cálculo no incluye R-454B/);
  const correo = correoInforme({ empresa: "Metal SL", r, enlace: "https://www.evidran.com/huella/informe/x" });
  assert.match(correo.html, /Es un resultado parcial:<\/strong> no incluye R-454B/);
  assert.doesNotMatch(correoInforme({ empresa: "Metal SL", r: completo, enlace: "https://www.evidran.com/huella/informe/x" }).html, /parcial/);
});

test("cada partida enseña su operación y de dónde sale el factor", () => {
  const r = calcular({ ...CASO, fugas: [{ gas: "R-410A", kg: 3 }, { gas: "Otro", nombre: "R-454B", pca: 466, kg: 1.5 }] }, COMERCIALIZADORAS);
  const de = (texto) => r.partidas.find((p) => p.etiqueta.includes(texto));
  assert.equal(operacion(de("R-410A")), "3 kg × PCA 2256 = 6,768 t CO₂e");
  assert.equal(de("R-410A").procedencia, "PCA de la lista del MITECO");
  assert.equal(de("R-454B").procedencia, "PCA escrito por ti");
  assert.equal(operacion(de("Gas natural")), "100.800 kWh × 0,1824464 kg CO₂e/kWh = 18,391 t CO₂e");
  assert.equal(de("Gas natural").procedencia, "Factor del MITECO para 2025");
  assert.equal(operacion(de("Electricidad")), "90.000 kWh × 0,251 kg CO₂e/kWh = 22,590 t CO₂e");
  assert.match(de("Electricidad").procedencia, /comercializadora en 2025, según el MITECO/);
  const renovable = calcular({ ...CASO, electricidad: [{ ...CASO.electricidad[0], gdo: "renovable" }] }, COMERCIALIZADORAS);
  assert.equal(operacion(renovable.partidas.at(-1)), "90.000 kWh × 0 kg CO₂e/kWh = 0,000 t CO₂e");
});

test("simulador, objetivo y texto para cuestionarios", () => {
  const { escenarios } = simular(CASO, COMERCIALIZADORAS);
  assert.deepEqual(escenarios.map((e) => [e.titulo, toneladas(e.total)]), [
    ["Electricidad con garantía de origen renovable", "24,7"],
    ["Un 10 % menos de combustible en vehículos", "46,6"],
    ["Un 10 % menos de combustible en instalaciones", "45,4"],
  ]);
  const r = calcular(CASO, COMERCIALIZADORAS);
  const o = objetivo(r, 20);
  assert.equal(o.texto, "Reducir un 20 % las emisiones de la electricidad comprada en 2027 respecto a 2025 (de 22,6 t CO₂e a 18,1 t CO₂e).");
  const t = textoCuestionario(r, "Metal SL");
  assert.match(t, /^Metal SL ha calculado su huella de carbono de 2025/);
  assert.match(t, /v17, 7 de mayo de 2026/);
  assert.match(t, /No incluye el alcance 3/);
  assert.equal(limpiarEntrada({ anio: 1999 }), null);
  assert.deepEqual(limpiarEntrada({ anio: 2025, fijas: [{ combustible: "gas_natural", cantidad: "1.000,5", raro: "x" }] }).fijas, [
    { combustible: "gas_natural", cantidad: 0, detalle: null, aprox: false },
  ]);
});

function montar(agenda) {
  const datos = crearDatosHuellaMemoria(agenda);
  const enviados = [];
  const deps = {
    datos,
    correo: { remitente: "app@evidran.com", async enviar(m) { enviados.push(m); } },
    comercializadoras: COMERCIALIZADORAS,
    ahora: () => new Date("2026-10-30T10:00:00Z"),
    ajustes: () => ({ base: "https://www.evidran.com", avisos: "demo@evidran.com" }),
    cron: "",
  };
  const handler = crearCalculadora(deps);
  let ip = 0;
  const llamar = async (body) => {
    const res = { statusCode: 0, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    await handler({ method: body.metodo || "POST", headers: { "x-forwarded-for": `10.1.0.${++ip}` }, body }, res);
    return res;
  };
  return { datos, enviados, llamar, deps };
}

test("calcular, pedir el informe, confirmar con el enlace y darse de baja", async () => {
  const t = montar();
  assert.equal((await t.llamar({ accion: "calcular", entrada: { anio: 2025 } })).statusCode, 400);
  const c = await t.llamar({ accion: "calcular", entrada: CASO });
  assert.equal(c.statusCode, 200);
  assert.equal(t.datos._db.calculos[0].email, undefined);

  // Sin la casilla del informe o sin correo válido, no se envía nada.
  assert.equal((await t.llamar({ accion: "enviar", calculoId: c.body.id, email: "ana@metal.es", empresa: "Metal SL" })).statusCode, 400);
  assert.equal((await t.llamar({ accion: "enviar", calculoId: c.body.id, email: "mal", empresa: "Metal SL", informe: true })).statusCode, 400);
  // La trampa para robots responde bien pero no guarda ni envía.
  assert.equal((await t.llamar({ accion: "enviar", calculoId: c.body.id, email: "a@a.es", empresa: "X", informe: true, web: "spam" })).body.ok, true);
  assert.equal(t.datos._db.contactos.length, 0);

  const e = await t.llamar({ accion: "enviar", calculoId: c.body.id, email: "ana@metal.es", empresa: "Metal SL", telefono: "", informe: true, novedades: true, llamada: true });
  assert.deepEqual(e.body, { ok: true, correo: true });
  const contacto = t.datos._db.contactos[0];
  assert.equal(contacto.acepta_novedades, true);
  assert.equal(contacto.acepta_llamada, false, "sin teléfono no puede aceptar llamada");
  assert.equal(t.enviados.length, 1);
  assert.match(t.enviados[0].asunto, /Tu informe de huella de carbono de 2025/);
  assert.match(t.enviados[0].html, /47,2 t CO₂e/);
  const token = t.enviados[0].html.match(/\/huella\/informe\/([A-Za-z0-9_-]+)/)[1];
  assert.equal(contacto.token_hash, hashToken(token));

  // Abrir el enlace confirma y avisa una sola vez.
  const i = await t.llamar({ accion: "informe", token });
  assert.equal(i.body.empresa, "Metal SL");
  assert.equal(i.body.entrada.anio, 2025);
  assert.ok(t.datos._db.contactos[0].confirmado_en);
  assert.equal(t.enviados.at(-1).para, "demo@evidran.com");
  assert.match(t.enviados.at(-1).asunto, /Nuevo contacto de la calculadora: Metal SL · 47,2 t/);
  await t.llamar({ accion: "informe", token });
  assert.equal(t.enviados.length, 2);
  assert.equal(t.datos._db.contactos[0].visitas_informe, 2);

  assert.equal((await t.llamar({ accion: "baja", token })).statusCode, 200);
  assert.equal(t.datos._db.contactos[0].acepta_novedades, false);
  assert.equal((await t.llamar({ accion: "informe", token: "x".repeat(22) })).statusCode, 404);
});

async function pedirYConfirmar(t, { telefono = "986 555 777", llamada = true, empresa = "Metal SL" } = {}) {
  const c = await t.llamar({ accion: "calcular", entrada: CASO });
  await t.llamar({ accion: "enviar", calculoId: c.body.id, email: "ana@metal.es", empresa, telefono, informe: true, llamada });
  const token = t.enviados.filter((m) => m.para === "ana@metal.es").at(-1).html.match(/\/huella\/informe\/([A-Za-z0-9_-]+)/)[1];
  await t.llamar({ accion: "informe", token });
  return token;
}

test("quien acepta la llamada pasa a la lista de llamadas al confirmar, a la persona con menos pendientes", async () => {
  const agenda = {
    contactos: [
      { id: "c1", empresa: "Otra", telefono: "986000001", resultado: null, no_llamar: false, setter_id: "s1" },
      { id: "c2", empresa: "Otra 2", telefono: "986000002", resultado: "volver", no_llamar: false, setter_id: "s1" },
    ],
    setters: [{ id: "s1", nombre: "Marta", activo: true }, { id: "s2", nombre: "Luis", activo: true }, { id: "s3", nombre: "Eva", activo: false }],
  };
  const t = montar(agenda);
  await pedirYConfirmar(t);
  const nuevo = agenda.contactos.at(-1);
  assert.equal(nuevo.empresa, "Metal SL");
  assert.equal(nuevo.setter_id, "s2");
  assert.ok(nuevo.caliente_desde);
  assert.match(nuevo.origen, /^Calculadora de huella: 47,2 t CO₂e en 2025; fuente principal: la electricidad comprada \(48 %\)/);
  assert.match(t.enviados.at(-1).html, /Añadido arriba de la lista de llamadas \(asignado a Luis\)/);
  // Volver a abrir el enlace no lo duplica.
  const token = t.enviados[0].html.match(/\/huella\/informe\/([A-Za-z0-9_-]+)/)[1];
  await t.llamar({ accion: "informe", token });
  assert.equal(agenda.contactos.length, 3);
});

test("si su teléfono ya estaba, vuelve arriba; si pidió no ser llamado, se respeta; sin llamada, no entra", async () => {
  const agenda = {
    contactos: [
      { id: "c1", empresa: "Metal", telefono: "+34 986 555 777", resultado: "no_interesa", no_llamar: false, setter_id: "s1", notas: "Llamar en enero" },
      { id: "c2", empresa: "Fuera", telefono: "986 111 222", resultado: "no_llamar", no_llamar: true, setter_id: null },
    ],
    setters: [{ id: "s1", nombre: "Marta", activo: true }],
  };
  let t = montar(agenda);
  await pedirYConfirmar(t);
  assert.equal(agenda.contactos.length, 2);
  assert.equal(agenda.contactos[0].resultado, "volver");
  assert.ok(agenda.contactos[0].caliente_desde);
  assert.match(agenda.contactos[0].notas, /^Llamar en enero\n30\/10\/2026: Calculadora de huella/);
  assert.match(t.enviados.at(-1).html, /Ya estaba en la lista: vuelve arriba \(Marta\)/);

  t = montar(agenda);
  await pedirYConfirmar(t, { telefono: "986111222" });
  assert.equal(agenda.contactos[1].caliente_desde, undefined);
  assert.match(t.enviados.at(-1).html, /«No llamar»: no se ha añadido/);

  t = montar(agenda);
  await pedirYConfirmar(t, { telefono: "986999888", llamada: false });
  assert.equal(agenda.contactos.length, 2);
});

test("el cron borra los contactos sin actividad en 24 meses y nada más", async () => {
  const t = montar();
  await pedirYConfirmar(t, { llamada: false });
  t.datos._db.contactos.push({ ...t.datos._db.contactos[0], id: "viejo", ultima_actividad: "2024-10-29T00:00:00.000Z" });
  t.datos._db.contactos.push({ ...t.datos._db.contactos[0], id: "justo", ultima_actividad: "2024-10-31T00:00:00.000Z" });
  const r = await t.llamar({ metodo: "GET" });
  assert.equal(r.body.borrados, 1);
  assert.deepEqual(r.body.avisos, { anio: ULTIMO_ANIO, enviados: 0, pendientes: 0 }, "con los factores de siempre no se avisa a nadie");
  assert.deepEqual(t.datos._db.contactos.map((c) => c.id).slice(1), ["justo"]);
  assert.equal(t.datos._db.calculos.length, 1, "los cálculos (sin datos personales) se quedan");
  // Con CRON_SECRET, sin la cabecera correcta no hace nada.
  const conClave = crearCalculadora({ datos: t.datos, comercializadoras: COMERCIALIZADORAS, ahora: () => new Date(), ajustes: () => ({}), cron: "x" });
  const res = { status(c) { this.c = c; return this; }, json(b) { this.b = b; return this; } };
  await conClave({ method: "GET", headers: {}, body: {} }, res);
  assert.equal(res.c, 401);
  assert.equal(typeof limpiar, "function");
});

// Primer uso real (28 nov 2026): una cooperativa grande con biomasa, gasóleo
// repetido en dos bloques y mucha maquinaria.
const COOPERATIVA = {
  anio: 2025,
  fijas: [
    { combustible: "gas_natural", cantidad: 21551632 },
    { combustible: "biomasa", detalle: "hueso", cantidad: 37834220 },
    { combustible: "gasoleo_a", cantidad: 281520 },
  ],
  vehiculos: [
    { combustible: "gasoleo_a", categoria: "n2n3", cantidad: 281520 },
    { combustible: "gasolina", categoria: "m1", cantidad: 15440 },
  ],
  maquinaria: [{ combustible: "gasoleo_b", tipo: "maq_industrial", cantidad: 1290180 }],
  electricidad: [{ comercializadora: "Otras", gdo: "no", kwh: 25641429.27 }],
};

test("la biomasa explica que su CO₂ no se suma", () => {
  const r = calcular(COOPERATIVA, COMERCIALIZADORAS);
  const bio = r.partidas.find((p) => p.combustible === "biomasa");
  assert.match(bio.nota, /no se suma/);
  assert.equal(r.partidas.filter((p) => p.nota).length, 1);
});

test("avisa del mismo consumo puesto en dos sitios, sin quitarlo", () => {
  const r = calcular(COOPERATIVA, COMERCIALIZADORAS);
  assert.equal(r.avisos.length, 1);
  assert.match(r.avisos[0], /^Has puesto 281\.520 l de gasóleo A \(diésel\) en instalaciones y en vehículos\./);
  assert.equal(r.parcial, false);
  assert.equal(r.partidas.filter((p) => p.combustible === "gasoleo_a").length, 2);
  const sinRepetir = calcular({ ...COOPERATIVA, fijas: COOPERATIVA.fijas.slice(0, 2) }, COMERCIALIZADORAS);
  assert.deepEqual(sinRepetir.avisos, []);
});

test("escenario de maquinaria y «menos del 1 %»", () => {
  const { escenarios } = simular(COOPERATIVA, COMERCIALIZADORAS);
  const maq = escenarios.find((e) => /maquinaria/.test(e.titulo));
  assert.ok(maq);
  assert.equal(maq.pctTexto, "2 %");
  const veh = escenarios.find((e) => /vehículos/.test(e.titulo));
  assert.equal(veh.pct, 0);
  assert.equal(veh.pctTexto, "menos del 1 %");
});

test("el texto para clientes dice «procede de», no «es los»", () => {
  const t = textoCuestionario(calcular(COOPERATIVA, COMERCIALIZADORAS), "Coop");
  assert.match(t, /La mayor parte procede de los combustibles de las instalaciones \(\d+ % del total\)\./);
  assert.doesNotMatch(t, /es los/);
});

// «Guárdalo para seguir luego» (fase 2, 1 dic 2026): el formulario a medias,
// tal como lo dejó, con lo escrito aunque aún no sea un número.
const A_MEDIAS = {
  anio: 2025,
  fijas: [{ combustible: "gas_natural", cantidad: 100800, cantidadTexto: "100.800" }],
  vehiculos: [{ combustible: "gasoleo_a", categoria: "n1", cantidad: 0, cantidadTexto: "unos 2500" }],
  maquinaria: [],
  fugas: [{ gas: "", kg: 0 }],
  electricidad: [{ comercializadora: "", gdo: "no", kwh: 0 }],
};

test("guardar a medias: pide correo y empresa, manda el enlace y no es un informe", async () => {
  const t = montar();
  assert.equal((await t.llamar({ accion: "guardar", borrador: A_MEDIAS })).statusCode, 400, "sin correo");
  const vacio = { anio: 2025, fijas: [{ combustible: "gas_natural", cantidad: 0 }], electricidad: [{ comercializadora: "", gdo: "no", kwh: 0 }] };
  const sinNada = await t.llamar({ accion: "guardar", borrador: vacio, email: "ana@metal.es", empresa: "Metal SL" });
  assert.equal(sinNada.statusCode, 400);
  assert.match(sinNada.body.error, /Escribe algún dato/);
  assert.equal((await t.llamar({ accion: "guardar", borrador: { ...A_MEDIAS, anio: 1990 }, email: "ana@metal.es", empresa: "Metal SL" })).statusCode, 400);
  // Trampa para robots: responde bien y no guarda.
  assert.equal((await t.llamar({ accion: "guardar", borrador: A_MEDIAS, email: "a@a.es", empresa: "X", web: "spam" })).body.ok, true);
  assert.equal(t.datos._db.contactos.length, 0);

  const g = await t.llamar({ accion: "guardar", borrador: A_MEDIAS, email: "ana@metal.es", empresa: "Metal SL", novedades: true });
  assert.deepEqual(g.body, { ok: true, correo: true });
  const c = t.datos._db.contactos[0];
  assert.equal(c.tipo, "guardado");
  assert.equal(c.calculo_id, null);
  assert.equal(c.acepta_novedades, true);
  assert.equal(c.acepta_llamada, false);
  assert.equal(c.borrador.vehiculos[0].cantidadTexto, "unos 2500", "se guarda lo escrito aunque aún no sea un número");
  assert.equal(t.datos._db.calculos.length, 0, "guardar a medias no cuenta como cálculo");
  assert.equal(t.enviados.length, 1);
  assert.equal(t.enviados[0].para, "ana@metal.es");
  assert.equal(t.enviados[0].asunto, "Tu cálculo de huella, guardado para seguir luego");
  assert.match(t.enviados[0].html, /Seguir con mi cálculo/);
  assert.match(t.enviados[0].html, /has guardado un cálculo en evidran\.com\/huella/);
  const token = t.enviados[0].html.match(/\/huella\/seguir\/([A-Za-z0-9_-]+)/)[1];
  assert.equal(c.token_hash, hashToken(token));
  // El enlace de seguir no abre un informe.
  assert.equal((await t.llamar({ accion: "informe", token })).statusCode, 404);
});

test("abrir el enlace devuelve el formulario, confirma el correo y avisa una vez", async () => {
  const t = montar();
  await t.llamar({ accion: "guardar", borrador: A_MEDIAS, email: "ana@metal.es", empresa: "Metal SL" });
  const token = t.enviados[0].html.match(/\/huella\/seguir\/([A-Za-z0-9_-]+)/)[1];
  const s = await t.llamar({ accion: "seguir", token });
  assert.equal(s.statusCode, 200);
  assert.equal(s.body.empresa, "Metal SL");
  assert.equal(s.body.email, "ana@metal.es");
  assert.equal(s.body.novedades, false);
  assert.deepEqual(s.body.borrador.fijas, A_MEDIAS.fijas);
  assert.ok(t.datos._db.contactos[0].confirmado_en);
  const aviso = t.enviados.at(-1);
  assert.equal(aviso.para, "demo@evidran.com");
  assert.equal(aviso.asunto, "Cálculo de huella guardado a medias: Metal SL");
  assert.match(aviso.html, /18,4 t CO₂e, provisional/, "lo que lleva: solo el gas natural");
  assert.match(aviso.html, /Metal SL ha guardado su cálculo de huella para seguir luego y ha abierto el enlace del correo/);
  await t.llamar({ accion: "seguir", token });
  assert.equal(t.enviados.length, 2, "el aviso solo la primera vez");
  assert.equal(t.datos._db.contactos[0].visitas_informe, 2);
  assert.equal((await t.llamar({ accion: "seguir", token: "x".repeat(22) })).statusCode, 404);
});

test("con el enlace, guardar actualiza lo guardado sin mandar otro correo", async () => {
  const t = montar();
  await t.llamar({ accion: "guardar", borrador: A_MEDIAS, email: "ana@metal.es", empresa: "Metal SL" });
  const token = t.enviados[0].html.match(/\/huella\/seguir\/([A-Za-z0-9_-]+)/)[1];
  const nuevo = { ...A_MEDIAS, vehiculos: [{ combustible: "gasoleo_a", categoria: "n1", cantidad: 2500, cantidadTexto: "2500" }] };
  const g = await t.llamar({ accion: "guardar", token, borrador: nuevo });
  assert.deepEqual(g.body, { ok: true, actualizado: true });
  assert.equal(t.datos._db.contactos.length, 1);
  assert.equal(t.datos._db.contactos[0].borrador.vehiculos[0].cantidadTexto, "2500");
  assert.equal(t.enviados.length, 1);
  assert.equal((await t.llamar({ accion: "guardar", token: "x".repeat(22), borrador: nuevo })).statusCode, 404);
  // El enlace de un informe no sirve para guardar a medias.
  const informe = await pedirYConfirmar(t, { llamada: false });
  assert.equal((await t.llamar({ accion: "guardar", token: informe, borrador: nuevo })).statusCode, 404);
  // Y el de seguir sirve para darse de baja de los avisos.
  assert.equal((await t.llamar({ accion: "baja", token })).statusCode, 200);
  assert.ok(t.datos._db.contactos[0].baja_en);
});

test("lo guardado a medias solo lleva claves simples y textos cortos", () => {
  const b = limpiarBorrador({
    anio: "2025",
    fijas: [{ combustible: "gas_natural", cantidadTexto: "x".repeat(500), "mal-clave": 1, anidado: { a: 1 }, lista: [1], aprox: true, n: Infinity }],
    vehiculos: "no es una lista",
    otros: [{ a: 1 }],
    electricidad: [null, [1, 2], { comercializadora: "IBERDROLA" }],
  });
  assert.equal(b.anio, 2025);
  assert.deepEqual(Object.keys(b), ["anio", "fijas", "vehiculos", "maquinaria", "fugas", "electricidad"]);
  assert.deepEqual(b.fijas, [{ combustible: "gas_natural", cantidadTexto: "x".repeat(160), aprox: true, n: 0 }]);
  assert.deepEqual(b.vehiculos, []);
  assert.deepEqual(b.electricidad, [{ comercializadora: "IBERDROLA" }]);
  assert.equal(limpiarBorrador({ anio: 2025.5 }), null);
  assert.equal(limpiarBorrador(null), null);
  assert.equal(borradorConDatos(b), true);
  assert.equal(borradorConDatos(limpiarBorrador({ anio: 2025, fijas: [{ combustible: "gas_natural", cantidadTexto: "  " }] })), false);
});

// Aviso anual de factores nuevos (fase 2, 1 dic 2026).
function contacto(t, campos) {
  const x = {
    id: crypto.randomUUID(), creado_en: `2026-0${t.datos._db.contactos.length + 1}-01T00:00:00Z`, tipo: "informe", calculo_id: null,
    email: "ana@metal.es", empresa: "Metal SL", telefono: null, acepta_novedades: true, acepta_llamada: false,
    token_hash: crypto.randomUUID(), confirmado_en: "2026-01-01T00:00:00Z", baja_en: null, aviso_anio: 2025, ...campos,
  };
  t.datos._db.contactos.push(x);
  return x;
}

test("aviso anual: solo a quien lo aceptó y confirmó, uno por correo, con su último cálculo y enlace de baja", async () => {
  const t = montar();
  const c = await t.llamar({ accion: "calcular", entrada: CASO });
  const a1 = contacto(t, { calculo_id: c.body.id });
  const a2 = contacto(t, { email: "Ana@Metal.es ", tipo: "guardado", borrador: { anio: 2025 } });
  contacto(t, { email: "sin@novedades.es", acepta_novedades: false });
  contacto(t, { email: "sin@confirmar.es", confirmado_en: null });
  contacto(t, { email: "de@baja.es", baja_en: "2026-02-01T00:00:00Z" });
  contacto(t, { email: "ya@avisado.es", aviso_anio: 2026 });

  const r = await enviarAvisoAnual(t.deps, { anio: 2026 });
  assert.deepEqual(r, { anio: 2026, enviados: 1, pendientes: 0 });
  assert.equal(t.enviados.length, 2);
  const [aviso, resumen] = t.enviados;
  assert.equal(aviso.para, "ana@metal.es");
  assert.equal(aviso.asunto, "Ya están los factores de 2026: calcula tu huella de 2026");
  assert.match(aviso.html, /factores de emisión de 2026 en su calculadora/);
  assert.match(aviso.html, /Tu último cálculo, el de 2025, dio <strong>47,2 t CO₂e<\/strong>/);
  assert.match(aviso.html, /Calcular mi huella de 2026/);
  const token = aviso.html.match(/\/huella\/baja\/([A-Za-z0-9_-]+)/)[1];
  assert.equal(aviso.lista.unsubscribe, `https://www.evidran.com/huella/baja/${token}`);
  assert.equal(resumen.para, "demo@evidran.com");
  assert.equal(resumen.asunto, "Aviso anual de factores de 2026: enviado a 1 contacto");
  const db = t.datos._db.contactos;
  assert.deepEqual([a1, a2].map((x) => db.find((y) => y.id === x.id).aviso_anio), [2026, 2026]);
  assert.equal(db.find((y) => y.id === a1.id).baja_hash, hashToken(token));

  // Otra vuelta del cron el mismo año: nada.
  assert.deepEqual(await enviarAvisoAnual(t.deps, { anio: 2026 }), { anio: 2026, enviados: 0, pendientes: 0 });
  assert.equal(t.enviados.length, 2);

  // La baja desde el aviso vale para todo lo que dejó con ese correo.
  assert.equal((await t.llamar({ accion: "baja", token })).statusCode, 200);
  assert.deepEqual([a1, a2].map((x) => db.find((y) => y.id === x.id).acepta_novedades), [false, false]);
  assert.ok(db.find((y) => y.id === a2.id).baja_en);
  assert.equal(db.find((y) => y.email === "ya@avisado.es").acepta_novedades, true, "a los demás no les toca");
});

test("aviso anual: como mucho un tope al día; los demás, al día siguiente", async () => {
  const t = montar();
  for (const e of ["a@a.es", "b@b.es", "c@c.es"]) contacto(t, { email: e, empresa: e });
  assert.deepEqual(await enviarAvisoAnual(t.deps, { anio: 2026, tope: 2 }), { anio: 2026, enviados: 2, pendientes: 1 });
  assert.match(t.enviados.at(-1).html, /Quedan para los próximos días<\/td><td[^>]*>1</);
  assert.deepEqual(await enviarAvisoAnual(t.deps, { anio: 2026, tope: 2 }), { anio: 2026, enviados: 1, pendientes: 0 });
  assert.deepEqual(t.enviados.filter((m) => m.para !== "demo@evidran.com").map((m) => m.para), ["a@a.es", "b@b.es", "c@c.es"]);
  assert.doesNotMatch(t.enviados.find((m) => m.para === "c@c.es").html, /Tu último cálculo/, "sin cálculo no se inventa cifra");
});

test("aviso anual: si el correo falla, no se marca y se reintenta", async () => {
  const t = montar();
  contacto(t, {});
  t.deps.correo = { async enviar() { throw Object.assign(new Error("x"), { code: "ECONNECTION" }); } };
  assert.deepEqual(await enviarAvisoAnual(t.deps, { anio: 2026 }), { anio: 2026, enviados: 0, pendientes: 1 });
  assert.equal(t.datos._db.contactos[0].aviso_anio, 2025);
});

test("los contactos nuevos ya conocen los factores de la calculadora; el correo lleva la baja en la cabecera", async () => {
  const t = montar();
  await pedirYConfirmar(t, { llamada: false });
  await t.llamar({ accion: "guardar", borrador: A_MEDIAS, email: "eva@x.es", empresa: "X" });
  assert.deepEqual(t.datos._db.contactos.map((c) => c.aviso_anio), [ULTIMO_ANIO, ULTIMO_ANIO]);
  const m = montarMensaje({ remitente: "app@evidran.com", para: "a@a.es", asunto: "x", html: "<p>x</p>", lista: { unsubscribe: "https://www.evidran.com/huella/baja/abc" } });
  assert.deepEqual(m.list, { unsubscribe: "https://www.evidran.com/huella/baja/abc" });
  assert.equal(montarMensaje({ remitente: "a@a.es", para: "b@b.es", asunto: "x", html: "x" }).list, undefined);
});

// 4 dic 2026, hotel: una sola fuente de alcance 1, luz con garantía de origen renovable, todo aproximado.
test("una sola fuente, garantía de origen renovable y todo aproximado: textos claros", () => {
  const r = calcular({ anio: 2025, fijas: [{ combustible: "gas_natural", cantidad: 2870, aprox: true }], vehiculos: [], maquinaria: [], fugas: [],
    electricidad: [{ comercializadora: "", gdo: "renovable", kwh: 27201, aprox: true }] }, COMERCIALIZADORAS);
  assert.equal(r.todoAproximado, true);
  assert.equal(notaAproximado(r), "Los consumos son aproximados.");
  const luz = r.partidas.find((p) => p.bloque === "electricidad");
  assert.match(luz.nota, /garantía de origen/);
  assert.match(luz.nota, /certificado/);
  const t = textoCuestionario(r, "Hotel");
  assert.match(t, /Todo procede de los combustibles de las instalaciones\./);
  assert.doesNotMatch(t, /mayor parte/);
  assert.match(t, /El alcance 2 es 0 porque la electricidad tiene garantía de origen renovable\./);
  assert.match(t, /Los consumos son estimaciones\./);
});

test("solo parte aproximada: «Parte de los consumos»; sin garantía de origen no hay nota", () => {
  const r = calcular({ anio: 2025, fijas: [{ combustible: "gas_natural", cantidad: 1000, aprox: true }, { combustible: "propano", cantidad: 500 }],
    vehiculos: [], maquinaria: [], fugas: [], electricidad: [{ comercializadora: "", gdo: "no", kwh: 1000 }] }, COMERCIALIZADORAS);
  assert.equal(r.todoAproximado, false);
  assert.equal(notaAproximado(r), "Parte de los consumos son aproximados.");
  assert.equal(r.partidas.find((p) => p.bloque === "electricidad").nota, null);
  const t = textoCuestionario(r, "X");
  assert.match(t, /La mayor parte procede de/);
  assert.doesNotMatch(t, /alcance 2 es 0/);
  assert.equal(notaAproximado(calcular({ ...r, anio: 2025, fijas: [{ combustible: "gas_natural", cantidad: 1000 }], electricidad: [] }, COMERCIALIZADORAS)), "");
});

test("«Pide tu demo gratis» desde el informe: un clic avisa una sola vez, con respuesta a quien la pide", async () => {
  const t = montar();
  const token = await pedirYConfirmar(t, { llamada: false, telefono: "" });
  const antes = t.enviados.length;
  const r = await t.llamar({ accion: "demo", token });
  assert.equal(r.statusCode, 200);
  assert.equal(t.enviados.length, antes + 1);
  const aviso = t.enviados.at(-1);
  assert.equal(aviso.para, "demo@evidran.com");
  assert.equal(aviso.responderA, undefined);
  assert.match(aviso.html, /mailto:ana@metal.es/);
  assert.match(aviso.asunto, /Pide una demo: Metal SL/);
  assert.match(aviso.html, /normas de 2026/);
  assert.ok(t.datos._db.contactos[0].demo_pedida_en);
  // Segundo clic (o recarga): no vuelve a avisar, y el informe ya sabe que la pidió.
  const otra = await t.llamar({ accion: "demo", token });
  assert.equal(otra.body.ya, true);
  assert.equal(t.enviados.length, antes + 1);
  assert.equal((await t.llamar({ accion: "informe", token })).body.demo, true);
  assert.equal((await t.llamar({ accion: "demo", token: "x".repeat(22) })).statusCode, 404);
});

test("demo: si el aviso no sale, no se marca como pedida y se puede reintentar", async () => {
  const t = montar();
  const token = await pedirYConfirmar(t, { llamada: false, telefono: "" });
  t.deps.correo.enviar = async () => { throw new Error("SMTP caído"); };
  assert.equal((await t.llamar({ accion: "demo", token })).statusCode, 502);
  assert.equal(t.datos._db.contactos[0].demo_pedida_en, undefined);
});

test("misma cifra en gas y en luz: avisa (4 dic, hotel); cifras distintas, no", () => {
  const base = { anio: 2025, vehiculos: [], maquinaria: [], fugas: [], electricidad: [{ comercializadora: "", gdo: "renovable", kwh: 27201 }] };
  const r = calcular({ ...base, fijas: [{ combustible: "gas_natural", cantidad: 27201 }] }, COMERCIALIZADORAS);
  assert.ok(r.avisos.some((a) => /^Has puesto 27\.201 kWh en gas natural y en electricidad\./.test(a)));
  assert.equal(r.parcial, false);
  const otra = calcular({ ...base, fijas: [{ combustible: "gas_natural", cantidad: 2870 }] }, COMERCIALIZADORAS);
  assert.equal(otra.avisos.length, 0);
});

test("si el mismo correo vuelve a pedir informe, el aviso dice que no es un contacto nuevo", async () => {
  const t = montar();
  await pedirYConfirmar(t, { llamada: false, telefono: "" });
  assert.match(t.enviados.at(-1).asunto, /^Nuevo contacto de la calculadora: Metal SL/);
  t.datos._db.contactos[0].creado_en = "2026-10-30T08:05:00Z";
  await pedirYConfirmar(t, { llamada: false, telefono: "", empresa: "Metal" });
  const aviso = t.enviados.at(-1);
  assert.match(aviso.asunto, /^Vuelve a calcular: Metal/);
  assert.match(aviso.html, /Ya había escrito antes/);
  assert.match(aviso.html, /pidió otro informe con este correo \(informe hoy a las 09:05\)/);
});

test("«¿Recomendarías esta calculadora?»: una respuesta por informe, con aviso y comentario", async () => {
  const t = montar();
  const token = await pedirYConfirmar(t, { llamada: false, telefono: "" });
  assert.equal((await t.llamar({ accion: "opinion", token })).statusCode, 400);
  const antes = t.enviados.length;
  const r = await t.llamar({ accion: "opinion", token, recomendaria: true, comentario: "  Muy útil;\n faltan   los refrigerantes  " });
  assert.equal(r.statusCode, 200);
  const c = t.datos._db.contactos[0];
  assert.equal(c.recomendaria, true);
  assert.equal(c.opinion, "Muy útil; faltan los refrigerantes");
  assert.ok(c.opinion_en);
  const aviso = t.enviados.at(-1);
  assert.equal(t.enviados.length, antes + 1);
  assert.match(aviso.asunto, /^Opinión de la calculadora: la recomendaría · Metal SL/);
  assert.equal(aviso.responderA, undefined);
  assert.match(aviso.html, /mailto:ana@metal.es/);
  assert.equal((await t.llamar({ accion: "opinion", token, recomendaria: false })).body.ya, true);
  assert.equal(t.datos._db.contactos[0].recomendaria, true);
  assert.equal(t.enviados.length, antes + 1);
  assert.equal((await t.llamar({ accion: "informe", token })).body.opinion, true);
});

test("«¿Tenéis alguna certificación?»: un clic, se puede cambiar y solo la primera avisa", async () => {
  const t = montar();
  const token = await pedirYConfirmar(t, { llamada: false, telefono: "" });
  assert.equal((await t.llamar({ accion: "certificacion", token, certificacion: "iso27001" })).statusCode, 400);
  const antes = t.enviados.length;
  assert.equal((await t.llamar({ accion: "certificacion", token, certificacion: "proceso" })).statusCode, 200);
  assert.equal(t.datos._db.contactos[0].certificacion, "proceso");
  assert.equal(t.enviados.length, antes + 1);
  assert.match(t.enviados.at(-1).asunto, /^Certificación: En proceso de certificarse · Metal SL/);
  assert.equal(t.enviados.at(-1).responderA, undefined);
  assert.match(t.enviados.at(-1).html, /Escribir a ana@metal.es/);
  await t.llamar({ accion: "certificacion", token, certificacion: "14001" });
  assert.equal(t.datos._db.contactos[0].certificacion, "14001");
  assert.equal(t.enviados.length, antes + 1);
  assert.equal((await t.llamar({ accion: "informe", token })).body.certificacion, "14001");
  await t.llamar({ accion: "demo", token });
  assert.match(t.enviados.at(-1).html, /Certificación<\/td><td[^>]*>ISO 14001/);
});

test("validación externa (10 dic): mayúsculas, cifras pequeñas y decimales del Excel", () => {
  const con = (comercializadora) => calcular({ anio: 2025, electricidad: [{ comercializadora, gdo: "no", kwh: 10000 }] }, COMERCIALIZADORAS);
  const oficial = con("ACCIONA COMERCIALIZADORA B2C, S.L.");
  const minusculas = con("  acciona comercializadora b2c s.l ");
  assert.equal(minusculas.total, oficial.total);
  assert.deepEqual(minusculas.avisos, []);
  assert.equal(minusculas.partidas[0].celdas[0], "ACCIONA COMERCIALIZADORA B2C, S.L.");
  assert.equal(toneladas(4), "0,004");
  assert.equal(toneladas(0.3), "0,0003");
  assert.equal(toneladas(12), "0,01");
  assert.equal(toneladas(0), "0,0");
  assert.equal(numeroExcel(0.125), "0,125");
  assert.equal(numeroExcel(0.1 + 0.2), "0,3");
  const r = calcular({ anio: 2025, fugas: [{ gas: "R-410A", kg: 0.125 }] }, COMERCIALIZADORAS);
  assert.ok(tablasMiteco(r).some((t) => t.filas.some((f) => f.includes("0,125"))));
});

test("alcance 2 a 0: solo se habla de garantía de origen si se marcó (10 dic)", () => {
  const luz = (gdo) => calcular({ anio: 2025, electricidad: [{ comercializadora: "ACCIONA COMERCIALIZADORA B2C, S.L.", gdo, kwh: 1000 }] }, COMERCIALIZADORAS);
  const sin = textoCuestionario(luz("no"));
  assert.doesNotMatch(sin, /garantía de origen/);
  assert.match(sin, /el MITECO da factor 0 a la comercializadora de la electricidad en 2025/);
  assert.match(textoCuestionario(luz("renovable")), /tiene garantía de origen renovable/);
});
