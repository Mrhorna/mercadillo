import test from 'node:test';
import assert from 'node:assert/strict';
import { clasificar, sugerir, ENTRADAS, CATEGORIAS_BASE } from '../js/diccionario.js';
import { UNIDADES } from '../js/util.js';

test('el diccionario es amplio y consistente', () => {
  assert.ok(ENTRADAS.length >= 250, `solo ${ENTRADAS.length} artículos`);
  const nombres = new Set();
  for (const e of ENTRADAS) {
    assert.ok(CATEGORIAS_BASE[e.categoria], `categoría desconocida en ${e.nombre}`);
    assert.ok(UNIDADES.includes(e.unidad), `unidad desconocida "${e.unidad}" en ${e.nombre}`);
    assert.ok(!nombres.has(e.nombre), `repetido: ${e.nombre}`);
    nombres.add(e.nombre);
  }
});

const CASOS = [
  ['leche gloria', 'abarrotes', 'Leche evaporada'], ['leche', 'lacteos'], ['Leche Laive deslactosada', 'lacteos'],
  ['yogurt gloria fresa', 'lacteos'], ['queso edam', 'lacteos', 'Queso edam'], ['queso', 'lacteos', 'Queso fresco'],
  ['crema de leche', 'lacteos'], ['crema dental colgate', 'aseo', 'Pasta dental'], ['huevos rosados', 'lacteos'],
  ['jabón bolívar', 'limpieza', 'Jabón de ropa'], ['jabón', 'aseo', 'Jabón'], ['jabón líquido', 'aseo'],
  ['detergente ace', 'limpieza'], ['Clorox', 'limpieza', 'Lejía'], ['sapolio lavavajilla', 'limpieza', 'Lavavajilla'],
  ['papel toilet elite', 'aseo', 'Papel higiénico'], ['papel toalla', 'limpieza'], ['papel aluminio', 'hogar'],
  ['shampoo head & shoulders', 'aseo', 'Champú'], ['Inca Kola 3L', 'bebidas', 'Gaseosa'], ['agua san luis', 'bebidas'],
  ['agua oxigenada', 'botiquin'], ['pañales huggies talla G', 'bebe', 'Pañales'], ['toallitas húmedas', 'bebe'],
  ['arena para gato', 'mascotas'], ['dog chow', 'mascotas'], ['paracetamol', 'botiquin'], ['sal de frutas', 'botiquin'],
  ['sal', 'abarrotes', 'Sal'], ['galletas soda field', 'snacks'], ['papas lays', 'snacks'], ['papas', 'verduras', 'Papa'],
  ['limones', 'verduras', 'Limón'], ['tomates', 'verduras'], ['ají panca', 'abarrotes'], ['ají amarillo', 'verduras'],
  ['ajíes verdes', 'verduras', 'Ají verde'], ['pechuga de pollo', 'carnes', 'Pechuga de pollo'], ['pollos', 'carnes', 'Pollo entero'],
  ['carne molida', 'carnes', 'Carne molida'], ['bisteck', 'carnes', 'Bistec'], ['hot dog', 'carnes'], ['jamón inglés', 'carnes'],
  ['pan francés', 'panaderia', 'Pan'], ['panetón', 'panaderia'], ['pan bimbo', 'panaderia', 'Pan de molde'],
  ['balón de gas', 'hogar'], ['gas', 'hogar'], ['focos led', 'hogar'], ['manzanilla', 'bebidas', 'Infusiones'],
  ['cerveza pilsen', 'bebidas'], ['atún florida', 'abarrotes'], ['aceite de oliva', 'abarrotes', 'Aceite de oliva'],
  ['aceite primor', 'abarrotes', 'Aceite'], ['vetarraga', 'verduras', 'Betarraga'], ['xyz raro', 'otros']
];

test('categoriza textos reales', () => {
  const fallas = [];
  for (const [txt, cat, nombre] of CASOS) {
    const r = clasificar(txt);
    if (r.categoria !== cat || (nombre && (!r.entrada || r.entrada.nombre !== nombre))) {
      fallas.push(`"${txt}" → ${r.categoria}${r.entrada ? ' / ' + r.entrada.nombre : ''} (esperado ${cat}${nombre ? ' / ' + nombre : ''})`);
    }
  }
  assert.deepEqual(fallas, []);
});

test('sugiere mientras se escribe y no repite lo que ya existe', () => {
  assert.deepEqual(sugerir('zana').map((e) => e.nombre), ['Zanahoria']);
  assert.equal(sugerir('zana', new Set(['zanahoria'])).length, 0);
  assert.ok(sugerir('inca').some((e) => e.nombre === 'Gaseosa'));
  assert.ok(sugerir('pañ').some((e) => e.nombre === 'Pañales'));
  assert.equal(sugerir('a').length, 0);
});
