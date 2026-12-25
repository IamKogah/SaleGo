'use strict';
// Diagnóstico de frescura del snapshot móvil; no modifica datos ni consulta proveedores.
const core = require('../src/salego/core');
const life = require('../src/salego/generated/lifecycle696');
const DAY_MS = 86400000;
const addDays = (date, days) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

function catalogReport(data, date = core.day()) {
  if (!life.valid(date)) throw Error('Fecha inválida. Utiliza AAAA-MM-DD.');
  if (!data || !['base', 'itau', 'tenpo'].every(key => Array.isArray(data[key]))) {
    throw Error('Snapshot inválido: faltan listas de catálogo.');
  }
  const rows = core.merged(data, date);
  const known = rows.filter(o => life.valid(o.checked) && o.checked <= date);
  const visible = known.filter(o => core.eligible(o, date));
  const availableToday = visible.filter(o => core.availability(o, date).today);
  const latestReview = known.reduce((latest, o) => o.checked > latest ? o.checked : latest, '') || null;
  // Conserva solo revisiones ya documentadas al corte; no supone nuevas revisiones.
  const projection = [1, 2, 7].map(days => {
    const at = addDays(date, days);
    const projected = known.filter(o => core.eligible(o, at));
    return { date: at, visible: projected.length, availableToday: projected.filter(o => core.availability(o, at).today).length };
  });
  const byBank = new Map();
  const bucket = name => {
    if (!byBank.has(name)) byBank.set(name, { bank: name, normalized: 0, visible: 0, availableToday: 0 });
    return byBank.get(name);
  };
  rows.forEach(o => bucket(o.bank).normalized++);
  visible.forEach(o => bucket(o.bank).visible++);
  availableToday.forEach(o => bucket(o.bank).availableToday++);
  const state = !visible.length ? 'blocked' : projection.slice(0, 2).some(d => !d.visible) ? 'at-risk' : 'available';
  return {
    date,
    build: typeof data.build === 'string' ? data.build : 'desconocida',
    raw: data.base.length + data.itau.length + data.tenpo.length,
    normalized: rows.length,
    visible: visible.length,
    availableToday: availableToday.length,
    hidden: rows.length - visible.length,
    latestReview,
    invalidOrFutureReview: rows.length - known.length,
    state,
    projection,
    banks: [...byBank.values()].sort((a,b) => b.visible - a.visible || a.bank.localeCompare(b.bank, 'es'))
  };
}

function parseArgs(args) {
  const options = { date: core.day(), simulated: false, json: false, strict: false, help: false };
  for (const arg of args) {
    if (arg === '--json') options.json = true;
    else if (arg === '--strict') options.strict = true;
    else if (arg === '--help') options.help = true;
    else if (arg.startsWith('--date=')) {
      if (options.simulated) throw Error('Solo se admite una fecha simulada.');
      options.date = arg.slice(7);
      options.simulated = true;
    } else throw Error('Opción no reconocida: ' + arg);
  }
  if (!life.valid(options.date)) throw Error('Fecha inválida. Utiliza --date=AAAA-MM-DD.');
  return options;
}

function run(args = process.argv.slice(2)) {
  const options = parseArgs(args);
  if (options.help) {
    console.log('Uso: node scripts/check-catalog.cjs [--json] [--strict] [--date=AAAA-MM-DD]');
    console.log('--strict exige ofertas visibles hoy y durante los próximos dos días del snapshot; no implica aprobación de beta.');
    console.log('--date es una simulación; nunca cambia la fecha de verificación real.');
    return 0;
  }
  const data = require('../src/salego/generated/catalog.json');
  const report = catalogReport(data, options.date);
  if (options.json) console.log(JSON.stringify({ ...report, simulated: options.simulated }, null, 2));
  else {
    console.log('SaleGo Mobile · diagnóstico del catálogo ' + report.build);
    console.log((options.simulated ? 'Fecha simulada: ' : 'Fecha de Chile: ') + report.date);
    console.log('Registros originales: ' + report.raw + ' | Normalizados: ' + report.normalized);
    console.log('Visibles: ' + report.visible + ' | Disponibilidad de calendario hoy: ' + report.availableToday + ' | Ocultos: ' + report.hidden);
    console.log('Última revisión documentada al corte: ' + (report.latestReview || 'sin revisión válida'));
    console.log('Revisión inválida o posterior al corte: ' + report.invalidOrFutureReview);
    console.log('Proyección sin nuevas verificaciones:');
    for (const p of report.projection) console.log('  ' + p.date + ': ' + p.visible + ' visibles, ' + p.availableToday + ' con calendario de ese día');
    console.log('Por banco:');
    for (const b of report.banks) console.log('  ' + b.bank + ': ' + b.visible + '/' + b.normalized + ' visibles · ' + b.availableToday + ' hoy');
    if (report.state === 'blocked') console.log('BLOQUEADO: no hay beneficios visibles según el catálogo. Revalidar fuentes oficiales.');
    else if (report.state === 'at-risk') console.log('AVISO: el catálogo puede quedar sin beneficios visibles dentro de dos días sin nuevas verificaciones.');
    else console.log('Hay beneficios visibles. Esto no confirma stock, cupos, elegibilidad individual ni preparación para beta.');
  }
  return report.state === 'blocked' || (options.strict && report.state === 'at-risk') ? 1 : 0;
}

if (require.main === module) {
  try { process.exitCode = run(); }
  catch (error) { console.error('Diagnóstico no disponible: ' + error.message); process.exitCode = 2; }
}

module.exports = { catalogReport, parseArgs };
