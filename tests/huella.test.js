// Pruebas de la calculadora de huella gratuita. Ejecutar: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { calcular, simular, objetivo, textoCuestionario, tablasMiteco, limpiarEntrada, toneladas, gasOficial, operacion } from "../public/huella/calculo.js";
import { COMERCIALIZADORAS } from "../public/huella/comercializadoras.js";
import { crearCalculadora, correoInforme, hashToken, limpiar, limpiarBorrador, borradorConDatos } from "../api/huella/_acciones.js";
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
  const handler = crearCalculadora({
    datos,
    correo: { remitente: "app@evidran.com", async enviar(m) { enviados.push(m); } },
    comercializadoras: COMERCIALIZADORAS,
    ahora: () => new Date("2026-10-30T10:00:00Z"),
    ajustes: () => ({ base: "https://www.evidran.com", avisos: "demo@evidran.com" }),
    cron: "",
  });
  let ip = 0;
  const llamar = async (body) => {
    const res = { statusCode: 0, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
    await handler({ method: body.metodo || "POST", headers: { "x-forwarded-for": `10.1.0.${++ip}` }, body }, res);
    return res;
  };
  return { datos, enviados, llamar };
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
  assert.deepEqual(r.body, { borrados: 1 });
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
