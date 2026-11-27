/**
 * Mercadito del Hogar: servidor en Google Apps Script.
 *
 * Guarda los datos de la app en ESTA hoja de cálculo (pestañas Categorias, Productos,
 * Lista y Compras). La app web le habla por internet con una clave familiar.
 *
 * Instalación (5 minutos): ver README.md del repositorio, sección "Conectar con Google Sheets".
 * No cambies los nombres de las pestañas ni de las columnas: la app los usa.
 */

// Recordatorio semanal por correo (opcional). Correos separados por coma.
// Ejemplo: var CORREOS_RECORDATORIO = 'yo@gmail.com, mama@gmail.com';
var CORREOS_RECORDATORIO = '';
// Enlace de la app, para el botón del correo. Ejemplo: 'https://usuario.github.io/mercadillo/'
var URL_APP = '';

var VERSION_SERVIDOR = 1;
var MAX_TEXTO = 300;

// t = texto, n = número (puede ir vacío), d = fecha AAAA-MM-DD,
// h = fecha y hora de registro AAAA-MM-DD HH:mm:ss (la pone el servidor si falta y nunca se cambia)
var TABLAS = {
  usuarios: {
    hoja: 'Usuarios',
    // rol: admin | usuario. letra: normal | grande | muygrande (tamaño por defecto de esa persona)
    campos: [['id', 't'], ['nombre', 't'], ['rol', 't'], ['letra', 't'], ['orden', 'n'], ['actualizado', 'n']]
  },
  categorias: {
    hoja: 'Categorias',
    campos: [['id', 't'], ['nombre', 't'], ['icono', 't'], ['orden', 'n'], ['actualizado', 'n']]
  },
  productos: {
    hoja: 'Productos',
    campos: [['id', 't'], ['nombre', 't'], ['categoria_id', 't'], ['unidad', 't'],
      ['frecuencia_dias', 'n'], ['archivado', 'n'], ['actualizado', 'n']]
  },
  lista: {
    hoja: 'Lista',
    campos: [['id', 't'], ['producto_id', 't'], ['cantidad', 'n'], ['nota', 't'],
      ['agregado_por', 't'], ['agregado_en', 'n'], ['actualizado', 'n']]
  },
  compras: {
    hoja: 'Compras',
    campos: [['id', 't'], ['fecha', 'd'], ['producto_id', 't'], ['producto', 't'], ['categoria', 't'],
      ['cantidad', 'n'], ['unidad', 't'], ['precio', 'n'], ['tienda', 't'], ['comprado_por', 't'],
      ['actualizado', 'n'], ['registrado', 'h']]
  },
  // Quién abrió la app y cuándo (una fila por ingreso).
  ingresos: {
    hoja: 'Ingresos',
    campos: [['id', 't'], ['usuario_id', 't'], ['nombre', 't'], ['registrado', 'h'], ['dispositivo', 't']],
    ultimas: 60
  }
};

/* ---------- Entrada web ---------- */

function doGet() {
  var clave = PropertiesService.getScriptProperties().getProperty('CLAVE');
  return json_({ ok: true, app: 'mercadito', version: VERSION_SERVIDOR, configurado: !!clave });
}

function doPost(e) {
  var res;
  try {
    var cuerpo = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    res = atender_(cuerpo);
  } catch (err) {
    res = { ok: false, error: 'servidor', detalle: String((err && err.message) || err) };
  }
  return json_(res);
}

function atender_(cuerpo) {
  var k = String(cuerpo.k || '');
  if (k.length < 16) return { ok: false, error: 'clave' };

  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var props = PropertiesService.getScriptProperties();
    var clave = props.getProperty('CLAVE');

    if (cuerpo.a === 'setup') {
      // La primera app que se conecta registra la clave familiar.
      if (!clave) {
        props.setProperty('CLAVE', k);
        clave = k;
      }
      if (clave !== k) return { ok: false, error: 'clave' };
      prepararHojas_();
      var vacio = estaVacio_();
      if (vacio && cuerpo.semilla) aplicarOps_(semillaAOps_(cuerpo.semilla));
      return { ok: true, vacio: vacio, estado: leerTodo_() };
    }

    if (!clave || clave !== k) return { ok: false, error: 'clave' };
    prepararHojas_();
    var r = aplicarOps_(cuerpo.ops || []);
    return { ok: true, estado: leerTodo_(), rechazados: r.rechazados };
  } finally {
    lock.releaseLock();
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Hojas ---------- */

function libro_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function hoja_(nombreTabla) {
  return libro_().getSheetByName(TABLAS[nombreTabla].hoja);
}

var VERSION_FORMATO = '3';

function prepararHojas_() {
  var ss = libro_();
  var props = PropertiesService.getScriptProperties();
  var formatear = props.getProperty('FORMATO') !== VERSION_FORMATO;
  Object.keys(TABLAS).forEach(function (t) {
    var def = TABLAS[t];
    var sh = ss.getSheetByName(def.hoja) || ss.insertSheet(def.hoja);
    var cab = sh.getRange(1, 1, 1, def.campos.length);
    if (sh.getLastRow() === 0) {
      cab.setValues([def.campos.map(function (c) { return c[0]; })]);
      cab.setFontWeight('bold');
      sh.setFrozenRows(1);
    } else if (formatear) {
      // Columnas nuevas (p. ej. "registrado"): se agrega su título si falta, sin tocar lo demás.
      var actual = cab.getValues()[0];
      var falta = def.campos.some(function (c, i) { return actual[i] === '' || actual[i] === null; });
      if (falta) {
        cab.setValues([def.campos.map(function (c, i) { return actual[i] === '' || actual[i] === null ? c[0] : actual[i]; })]);
        cab.setFontWeight('bold');
      }
    }
    if (formatear) {
      // Texto y fechas como texto plano: así Sheets no convierte "2026-11-27" ni "001".
      var filas = sh.getMaxRows();
      def.campos.forEach(function (c, i) {
        if (c[1] !== 'n') sh.getRange(1, i + 1, filas, 1).setNumberFormat('@');
      });
    }
  });
  if (formatear) props.setProperty('FORMATO', VERSION_FORMATO);
}

function estaVacio_() {
  return Object.keys(TABLAS).every(function (t) {
    return hoja_(t).getLastRow() < 2;
  });
}

function leerTabla_(t) {
  var def = TABLAS[t];
  var sh = hoja_(t);
  var ultima = sh.getLastRow();
  if (ultima < 2) return [];
  var desde = def.ultimas ? Math.max(2, ultima - def.ultimas + 1) : 2;
  var vals = sh.getRange(desde, 1, ultima - desde + 1, def.campos.length).getValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][0] === '' || vals[i][0] === null) continue;
    out.push(desdeFila_(def, vals[i]));
  }
  return out;
}

function leerTodo_() {
  var estado = { ts: Date.now() };
  Object.keys(TABLAS).forEach(function (t) { estado[t] = leerTabla_(t); });
  return estado;
}

function zona_() {
  // La zona de la hoja: es la que Sheets usa para guardar las fechas.
  return libro_().getSpreadsheetTimeZone() || Session.getScriptTimeZone() || 'America/Lima';
}

function desdeFila_(def, fila) {
  var o = {};
  def.campos.forEach(function (c, i) {
    var v = fila[i];
    if (c[1] === 'n') {
      var num = (v === '' || v === null) ? null : Number(v);
      o[c[0]] = (num === null || isNaN(num)) ? null : num;
    } else if (c[1] === 'd') {
      o[c[0]] = (v instanceof Date) ? Utilities.formatDate(v, zona_(), 'yyyy-MM-dd') : String(v).slice(0, 10);
    } else if (c[1] === 'h') {
      o[c[0]] = (v instanceof Date) ? Utilities.formatDate(v, zona_(), 'yyyy-MM-dd HH:mm:ss') : String(v);
    } else {
      o[c[0]] = (v instanceof Date) ? Utilities.formatDate(v, zona_(), 'yyyy-MM-dd') : String(v);
    }
  });
  return o;
}

function ahora_() {
  return Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd HH:mm:ss');
}

function aFila_(def, r) {
  return def.campos.map(function (c) {
    var v = r[c[0]];
    if (c[1] === 'n') {
      var num = Number(v);
      return (v === null || v === undefined || v === '' || !isFinite(num)) ? '' : num;
    }
    if (c[1] === 'd') {
      var s = String(v || '');
      return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd');
    }
    if (c[1] === 'h') {
      var h = String(v || '');
      return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(h) ? h : ahora_();
    }
    var txt = (v === null || v === undefined) ? '' : String(v).slice(0, MAX_TEXTO);
    // Evita que un texto que empieza con "=" se vuelva fórmula.
    return /^[=+\-@]/.test(txt) ? "'" + txt : txt;
  });
}

/* ---------- Escritura ---------- */

function semillaAOps_(semilla) {
  var ops = [];
  Object.keys(TABLAS).forEach(function (t) {
    (semilla[t] || []).forEach(function (r) { ops.push({ t: t, o: 'put', r: r }); });
  });
  return ops;
}

function aplicarOps_(ops) {
  var porTabla = {};
  var rechazados = 0;
  (ops || []).forEach(function (op) {
    var valida = op && TABLAS[op.t] && (
      (op.o === 'put' && op.r && op.r.id) || (op.o === 'del' && op.id));
    if (!valida) { rechazados++; return; }
    (porTabla[op.t] = porTabla[op.t] || []).push(op);
  });
  Object.keys(porTabla).forEach(function (t) { aplicarTabla_(t, porTabla[t]); });
  return { rechazados: rechazados };
}

function aplicarTabla_(t, ops) {
  var def = TABLAS[t];
  var sh = hoja_(t);
  var ncol = def.campos.length;
  var ultima = sh.getLastRow();
  var vals = ultima >= 2 ? sh.getRange(2, 1, ultima - 1, ncol).getValues() : [];
  var filaDe = {};
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][0] !== '' && vals[i][0] !== null) filaDe[String(vals[i][0])] = i + 2;
  }

  var cambios = {};
  var borrar = {};
  var nuevos = {};
  var ordenNuevos = [];
  ops.forEach(function (op) {
    var id = String(op.o === 'put' ? op.r.id : op.id);
    var fila = filaDe[id];
    if (op.o === 'put') {
      var valores = aFila_(def, op.r);
      // La fecha y hora de registro nunca se cambia: si la fila ya la tiene, se conserva.
      def.campos.forEach(function (c, k) {
        var previo = fila ? vals[fila - 2][k] : '';
        if (c[1] === 'h' && previo !== '' && previo !== null) valores[k] = previo;
      });
      if (fila) {
        cambios[fila] = valores;
        delete borrar[fila];
      } else {
        if (!(id in nuevos)) ordenNuevos.push(id);
        nuevos[id] = valores;
      }
    } else {
      if (fila) {
        borrar[fila] = true;
        delete cambios[fila];
      }
      delete nuevos[id];
    }
  });

  Object.keys(cambios).forEach(function (f) {
    sh.getRange(Number(f), 1, 1, ncol).setValues([cambios[f]]);
  });

  var filasNuevas = ordenNuevos.filter(function (id) { return id in nuevos; })
    .map(function (id) { return nuevos[id]; });
  if (filasNuevas.length) {
    var necesarias = ultima + filasNuevas.length + 1;
    if (sh.getMaxRows() < necesarias) sh.insertRowsAfter(sh.getMaxRows(), necesarias - sh.getMaxRows() + 50);
    sh.getRange(ultima + 1, 1, filasNuevas.length, ncol).setValues(filasNuevas);
  }

  var aBorrar = Object.keys(borrar).map(Number).sort(function (a, b) { return b - a; });
  if (aBorrar.length) {
    // Sheets no deja borrar todas las filas no congeladas: deja siempre filas de sobra.
    if (sh.getMaxRows() - aBorrar.length < 3) sh.insertRowsAfter(sh.getMaxRows(), 10);
    aBorrar.forEach(function (f) { sh.deleteRow(f); });
  }
}

/* ---------- Recordatorio semanal por correo (opcional) ---------- */

function enviarRecordatorio() {
  if (!CORREOS_RECORDATORIO) throw new Error('Escribe los correos en CORREOS_RECORDATORIO (arriba de este archivo).');
  var e = leerTodo_();
  var hoy = Utilities.formatDate(new Date(), zona_(), 'yyyy-MM-dd');
  var toca = calcularPorComprar_(e, hoy);
  var productos = {};
  e.productos.forEach(function (p) { productos[p.id] = p; });
  var enLista = e.lista.map(function (i) {
    var p = productos[i.producto_id];
    return p ? p.nombre + (i.cantidad > 1 ? ' (' + i.cantidad + ')' : '') : null;
  }).filter(function (n) { return n; });
  if (!toca.length && !enLista.length) return 'Nada que recordar';

  var lineas = [];
  if (toca.length) {
    lineas.push('Ya toca comprar:');
    toca.forEach(function (x) { lineas.push('- ' + x.nombre + ' (lo compraste hace ' + x.dias + ' días)'); });
    lineas.push('');
  }
  if (enLista.length) {
    lineas.push('En la lista:');
    enLista.forEach(function (n) { lineas.push('- ' + n); });
  }
  if (URL_APP) lineas.push('', 'Abrir la app: ' + URL_APP);
  MailApp.sendEmail({
    to: CORREOS_RECORDATORIO,
    subject: 'Mercadito: lo que toca comprar esta semana',
    body: lineas.join('\n')
  });
  return 'Enviado';
}

/** Ejecútala una vez para recibir el correo cada sábado a las 8 a. m. */
function activarRecordatorioSemanal() {
  ScriptApp.getProjectTriggers().forEach(function (tr) {
    if (tr.getHandlerFunction() === 'enviarRecordatorio') ScriptApp.deleteTrigger(tr);
  });
  ScriptApp.newTrigger('enviarRecordatorio').timeBased()
    .onWeekDay(ScriptApp.WeekDay.SATURDAY).atHour(8).create();
}

/** Si el enlace familiar se filtró: ejecútala, conecta de nuevo desde tu app y comparte el enlace nuevo. */
function reiniciarClave() {
  PropertiesService.getScriptProperties().deleteProperty('CLAVE');
}

function diasEntre_(a, b) {
  var da = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  var db = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((db - da) / 86400000);
}

// Misma regla que la app: frecuencia elegida o, si es automática, la mediana de los intervalos.
function calcularPorComprar_(e, hoy) {
  var enLista = {};
  e.lista.forEach(function (i) { enLista[i.producto_id] = true; });
  var fechas = {};
  e.compras.forEach(function (c) {
    (fechas[c.producto_id] = fechas[c.producto_id] || {})[c.fecha] = true;
  });
  var out = [];
  e.productos.forEach(function (p) {
    if (p.archivado || enLista[p.id] || !fechas[p.id] || p.frecuencia_dias === 0) return;
    var f = Object.keys(fechas[p.id]).sort();
    var frec = p.frecuencia_dias;
    if (!frec) {
      if (f.length < 3) return;
      var inter = [];
      for (var i = Math.max(1, f.length - 6); i < f.length; i++) inter.push(diasEntre_(f[i - 1], f[i]));
      inter.sort(function (a, b) { return a - b; });
      var m = Math.floor(inter.length / 2);
      frec = inter.length % 2 ? inter[m] : Math.round((inter[m - 1] + inter[m]) / 2);
    }
    var dias = diasEntre_(f[f.length - 1], hoy);
    if (frec > 0 && dias >= frec) out.push({ nombre: p.nombre, dias: dias });
  });
  return out.sort(function (a, b) { return b.dias - a.dias; });
}
