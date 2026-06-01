// build.mjs — Parsea los 10 examenes .htm + Respuestas.txt -> app/data.js
// Uso: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(fileURLToPath(import.meta.url));

// --- decodificar windows-1252 -> string JS ---
function readLatin(path) {
  const buf = readFileSync(path);
  // windows-1252 mapea casi 1:1 con latin1 para los rangos usados aqui
  return buf.toString("latin1");
}

const ENT = {
  nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü", quot: '"', amp: "&",
  lt: "<", gt: ">", ordm: "º", ordf: "ª", iquest: "¿", iexcl: "¡",
  hellip: "…", mdash: "—", ndash: "–", deg: "°", middot: "·", laquo: "«", raquo: "»",
};

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (_, name) => (name in ENT ? ENT[name] : `&${name};`));
}

function stripTags(html) {
  let s = html.replace(/<[^>]+>/g, " "); // tags completos
  s = s.replace(/<[^>]*$/g, " "); // fragmento de tag sin cerrar (por cortes)
  s = decodeEntities(s);
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

// --- correctas desde Respuestas.txt: { n -> 0|1|2 } ---
// Dos formatos conviven en los archivos:
//   A) "Pregrunta N: *** pts ****** Inciso x"  (numero junto a la respuesta)
//   B) lista de "Pregrunta N:" vacios y luego 20 lineas "*** pts ****** Inciso x"
// En ambos los "Inciso" aparecen en orden de pregunta 1..20, asi que tomamos
// la k-esima aparicion de "Inciso [abc]" como respuesta de la pregunta k.
function parseRespuestas(path) {
  const txt = readLatin(path);
  const letras = [...txt.matchAll(/Inciso\s+([abc])/gi)].map((m) =>
    m[1].toLowerCase()
  );
  const map = {};
  letras.forEach((letra, i) => {
    map[i + 1] = { a: 0, b: 1, c: 2 }[letra];
  });
  return map;
}

// --- parsear un examen .htm -> [{prompt, opciones:[...], correcta}] ---
function parseExamen(htmPath, correctas) {
  const html = readLatin(htmPath);

  // Localiza cada bloque de pregunta por su LEGEND "Pregunta N"
  const legendRe = /<LEGEND>[\s\S]*?Pregunta\s*(\d+)[\s\S]*?<\/LEGEND>/gi;
  const marks = [];
  let lm;
  while ((lm = legendRe.exec(html))) {
    marks.push({ n: +lm[1], start: lm.index, legendEnd: legendRe.lastIndex });
  }

  const preguntas = [];
  for (let i = 0; i < marks.length; i++) {
    const n = marks[i].n;
    const blockStart = marks[i].legendEnd;
    const blockEnd = i + 1 < marks.length ? marks[i + 1].start : html.length;
    let block = html.slice(blockStart, blockEnd);

    // corta material posterior a las preguntas (boton "Ver el Resultado", etc.)
    // El boton es un <INPUT> distinto al radio; cortamos en su apertura para
    // que su texto no se cuele en la ultima opcion.
    const cut = block.search(/<INPUT[^>]*type=button|onclick\s*=\s*sumar|name=Price|<\/FORM>/i);
    if (cut !== -1) block = block.slice(0, cut);

    // separa por los <INPUT ...> de tipo radio
    const parts = block.split(/<INPUT[^>]*type=radio[^>]*>/i);
    const prompt = stripTags(parts[0]);
    const opciones = parts.slice(1).map(stripTags).filter(Boolean).slice(0, 3);

    preguntas.push({
      n,
      prompt,
      opciones,
      correcta: correctas[n] ?? null,
    });
  }
  preguntas.sort((a, b) => a.n - b.n);
  return preguntas;
}

const examenes = [];
for (let i = 1; i <= 10; i++) {
  const dir = join(ROOT, `Cuest ${i}`);
  const correctas = parseRespuestas(join(dir, "Respuestas.txt"));
  const preguntas = parseExamen(join(dir, `Examen${i}.htm`), correctas);
  examenes.push({ id: i, titulo: `Cuestionario ${i}`, preguntas });
  // diagnostico
  const bad = preguntas.filter((p) => p.opciones.length !== 3 || p.correcta == null);
  console.log(
    `Examen ${i}: ${preguntas.length} preguntas` +
      (bad.length ? `  ! ${bad.length} con problemas (n=${bad.map((b) => b.n).join(",")})` : "  ok")
  );
}

mkdirSync(join(ROOT, "app"), { recursive: true });
const out =
  "// Generado por build.mjs — no editar a mano\n" +
  "window.EXAMENES = " +
  JSON.stringify(examenes, null, 0) +
  ";\n";
writeFileSync(join(ROOT, "app", "data.js"), out, "utf8");
console.log(`\nOK: app/data.js escrito (${examenes.length} examenes).`);
