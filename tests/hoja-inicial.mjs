// Arma los datos de una hoja "lista para usar": usuarios, categorías, catálogo y lista del día.
// Sirve para preparar la hoja de Google de una familia y para las pruebas.
import { estadoInicial } from '../js/seed.js';

const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Columnas de cada pestaña, en el mismo orden que apps-script/Code.gs
export const COLUMNAS = {
  usuarios: ['id', 'nombre', 'rol', 'letra', 'orden', 'actualizado'],
  categorias: ['id', 'nombre', 'icono', 'orden', 'actualizado'],
  productos: ['id', 'nombre', 'categoria_id', 'unidad', 'frecuencia_dias', 'archivado', 'actualizado'],
  lista: ['id', 'producto_id', 'cantidad', 'nota', 'agregado_por', 'agregado_en', 'actualizado'],
  compras: ['id', 'fecha', 'producto_id', 'producto', 'categoria', 'cantidad', 'unidad', 'precio', 'tienda', 'comprado_por', 'actualizado', 'registrado'],
  ingresos: ['id', 'usuario_id', 'nombre', 'registrado', 'dispositivo']
};
export const HOJAS = { usuarios: 'Usuarios', categorias: 'Categorias', productos: 'Productos', lista: 'Lista', compras: 'Compras', ingresos: 'Ingresos' };

/**
 * usuarios: [[nombre, rol, letra]]
 * lista: [{ nombre, categoria (id sin "c-"), unidad, cantidad, nota }]. Si el producto no existe en el catálogo, se crea.
 *   Sin cantidad, el ítem queda "sin indicar" y no se muestra un número inventado.
 * categoriasExtra: [[id, nombre, icono]] para categorías nuevas.
 */
export function hojaInicial({ usuarios = [], lista = [], categoriasExtra = [], ahora = Date.now() }) {
  const e = estadoInicial();
  const out = { usuarios: [], categorias: [], productos: [], lista: [], compras: [], ingresos: [] };
  usuarios.forEach(([nombre, rol, letra], i) => {
    out.usuarios.push({ id: 'u-' + slug(nombre), nombre, rol, letra, orden: i + 1, actualizado: ahora });
  });
  const cats = Object.values(e.categorias);
  const otros = cats.find((c) => c.id === 'c-otros');
  categoriasExtra.forEach(([id, nombre, icono], i) => {
    cats.push({ id: 'c-' + id, nombre, icono, orden: otros.orden + i, actualizado: ahora });
  });
  otros.orden += categoriasExtra.length;
  out.categorias = cats.map((c) => ({ ...c, actualizado: ahora }));
  const prods = Object.values(e.productos).map((p) => ({ ...p, frecuencia_dias: '', actualizado: ahora }));
  for (const it of lista) {
    let p = prods.find((x) => norm(x.nombre) === norm(it.nombre));
    if (!p) {
      const cid = 'c-' + it.categoria;
      if (!out.categorias.some((c) => c.id === cid)) throw new Error(`Categoría desconocida: ${it.categoria} (${it.nombre})`);
      p = { id: 'p-' + slug(it.nombre), nombre: it.nombre, categoria_id: cid, unidad: it.unidad || 'unid.', frecuencia_dias: '', archivado: 0, actualizado: ahora };
      prods.push(p);
    } else if (it.unidad) {
      p.unidad = it.unidad;
    }
    if (!out.lista.some((l) => l.producto_id === p.id)) {
      out.lista.push({ id: 'l-' + slug(it.nombre), producto_id: p.id, cantidad: it.cantidad ?? '', nota: it.nota || '', agregado_por: '', agregado_en: ahora, actualizado: ahora });
    }
  }
  out.productos = prods;
  return out;
}

/** Filas (con cabecera) por pestaña, para escribirlas en la hoja. */
export function filas(datos) {
  const r = {};
  for (const [t, cols] of Object.entries(COLUMNAS)) {
    r[HOJAS[t]] = [cols, ...datos[t].map((o) => cols.map((c) => (o[c] === null || o[c] === undefined ? '' : o[c])))];
  }
  return r;
}
