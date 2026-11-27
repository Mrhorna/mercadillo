// Simulación mínima de Google Apps Script para probar Code.gs en Node.
// Imita lo que importa: celdas, formato de texto, conversión automática de fechas y fórmulas.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const CODIGO = fs.readFileSync(path.join(aqui, '..', 'apps-script', 'Code.gs'), 'utf8');

class Hoja {
  constructor(nombre) {
    this.nombre = nombre;
    this.celdas = []; // filas (0-index) de valores
    this.formatos = {}; // columna (1-index) -> formato
    this.maxRows = 1000;
    this.congeladas = 0;
  }
  getName() { return this.nombre; }
  getMaxRows() { return this.maxRows; }
  getLastRow() {
    for (let r = this.celdas.length - 1; r >= 0; r--) {
      if ((this.celdas[r] || []).some((v) => v !== '' && v !== undefined && v !== null)) return r + 1;
    }
    return 0;
  }
  insertRowsAfter(_despues, n) { this.maxRows += n; }
  deleteRow(f) {
    if (this.maxRows - 1 <= this.congeladas) throw new Error("You can't delete all the rows on the sheet that are not frozen.");
    this.celdas.splice(f - 1, 1);
    this.maxRows -= 1;
  }
  setFrozenRows(n) { this.congeladas = n; }
  getRange(fila, col, nf = 1, nc = 1) {
    if (fila < 1 || col < 1 || fila + nf - 1 > this.maxRows) {
      throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
    }
    return new Rango(this, fila, col, nf, nc);
  }
}

class Rango {
  constructor(hoja, fila, col, nf, nc) { Object.assign(this, { hoja, fila, col, nf, nc }); }
  getValues() {
    const out = [];
    for (let r = 0; r < this.nf; r++) {
      const fila = this.hoja.celdas[this.fila - 1 + r] || [];
      const vals = [];
      for (let c = 0; c < this.nc; c++) {
        const v = fila[this.col - 1 + c];
        vals.push(v === undefined || v === null ? '' : v);
      }
      out.push(vals);
    }
    return out;
  }
  setValues(valores) {
    if (valores.length !== this.nf || valores.some((f) => f.length !== this.nc)) {
      throw new Error('The number of rows/columns in the data does not match the range.');
    }
    for (let r = 0; r < this.nf; r++) {
      const idx = this.fila - 1 + r;
      this.hoja.celdas[idx] = this.hoja.celdas[idx] || [];
      for (let c = 0; c < this.nc; c++) {
        const col = this.col + c;
        let v = valores[r][c];
        const esTexto = this.hoja.formatos[col] === '@';
        if (typeof v === 'string') {
          if (v.startsWith("'")) v = v.slice(1);
          else if (v.startsWith('=')) throw new Error('Se intentó escribir una fórmula: ' + v);
          else if (!esTexto && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = new Date(v + 'T12:00:00Z');
          else if (!esTexto && v !== '' && !isNaN(Number(v))) v = Number(v);
        }
        this.hoja.celdas[idx][col - 1] = v;
      }
    }
    return this;
  }
  setNumberFormat(f) {
    for (let c = 0; c < this.nc; c++) this.hoja.formatos[this.col + c] = f;
    return this;
  }
  setFontWeight() { return this; }
}

class Libro {
  constructor() { this.hojas = [new Hoja('Hoja 1')]; }
  getSheetByName(n) { return this.hojas.find((h) => h.nombre === n) || null; }
  getSpreadsheetTimeZone() { return 'America/Lima'; }
  insertSheet(n) { const h = new Hoja(n); this.hojas.push(h); return h; }
}

export function crearEntorno() {
  const libro = new Libro();
  const props = {};
  const correos = [];
  const disparadores = [];
  const ctx = {
    console,
    SpreadsheetApp: { getActiveSpreadsheet: () => libro },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => (k in props ? props[k] : null),
        setProperty: (k, v) => { props[k] = String(v); },
        deleteProperty: (k) => { delete props[k]; }
      })
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: {
      MimeType: { JSON: 'application/json' },
      createTextOutput: (s) => ({ contenido: s, setMimeType() { return this; } })
    },
    Utilities: {
      formatDate: (d, _tz, f) => (f.includes('HH') ? d.toISOString().replace('T', ' ').slice(0, 19) : d.toISOString().slice(0, 10))
    },
    Session: { getScriptTimeZone: () => 'America/Lima' },
    MailApp: { sendEmail: (o) => correos.push(o) },
    ScriptApp: {
      WeekDay: { SATURDAY: 'SATURDAY' },
      getProjectTriggers: () => disparadores,
      deleteTrigger: (t) => disparadores.splice(disparadores.indexOf(t), 1),
      newTrigger: (fn) => {
        const b = { timeBased: () => b, onWeekDay: () => b, atHour: () => b,
          create: () => disparadores.push({ getHandlerFunction: () => fn }) };
        return b;
      }
    }
  };
  vm.createContext(ctx);
  vm.runInContext(CODIGO, ctx, { filename: 'Code.gs' });
  const post = (cuerpo) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(cuerpo) } }).contenido);
  const get = () => JSON.parse(ctx.doGet().contenido);
  return { ctx, libro, props, correos, disparadores, post, get };
}
