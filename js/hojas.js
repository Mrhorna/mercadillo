// Hojas (ventanas que suben desde abajo): comprar, editar, agregar a la lista, productos y categorías.
import { getEstado, uno, todos, put, del, lote, miNombre, esAdmin } from './store.js';
import { statsProducto, frecuentes, tiendasRecientes, porComprar, tienePrecio } from './analytics.js';
import {
  esc, money, hoyStr, sumarDias, fechaCorta, haceDias, parsePrecio, parseCantidad, fmtCant, conUnidad, uid, norm,
  ahoraTexto, horaTexto, fechaHoraTexto,
  UNIDADES, cadaCuanto
} from './util.js';
import { ui, registrar, abrirHoja, cerrarHoja, cabHoja, aviso, ico, $, $$, vibrar, render } from './ui.js';
import { ICONOS_CATEGORIA } from './seed.js';
import { clasificar, sugerir, CATEGORIAS_BASE } from './diccionario.js';

/* ---------- Ayudas de datos ---------- */
const SIN_CAT = { id: 'c-otros', nombre: 'Otros', icono: '📦', orden: 999 };
export const catDeProducto = (p) => (p && getEstado().categorias[p.categoria_id]) || SIN_CAT;
export const categoriasOrdenadas = () => todos('categorias')
  .sort((a, b) => (a.orden || 0) - (b.orden || 0) || a.nombre.localeCompare(b.nombre));
export const productosActivos = () => todos('productos').filter((p) => !p.archivado);
export const itemDeProducto = (pid) => todos('lista').find((i) => i.producto_id === pid);
export const idItem = (pid) => 'l-' + String(pid).replace(/^p-/, '');
/** Ítems de la lista con su producto, uno por producto (por si quedaron repetidos de antes). */
export function itemsDeLista() {
  const e = getEstado();
  const vistos = new Set();
  return todos('lista')
    .sort((a, b) => (a.agregado_en || 0) - (b.agregado_en || 0))
    .map((i) => ({ i, p: e.productos[i.producto_id] }))
    .filter((x) => x.p && !vistos.has(x.p.id) && vistos.add(x.p.id));
}

export function agregarALista(pid, cantidad = null) {
  if (itemDeProducto(pid)) return;
  // Id fijo por producto: si dos personas lo agregan a la vez (o sin internet), queda uno solo.
  put('lista', { id: idItem(pid), producto_id: pid, cantidad, nota: '', agregado_por: miNombre(), agregado_en: Date.now() });
}

/** Asegura que exista la categoría del diccionario (p. ej. Mascotas) y devuelve su id. */
export function asegurarCategoria(clave) {
  const cid = 'c-' + clave;
  if (uno('categorias', cid)) return cid;
  const base = CATEGORIAS_BASE[clave] || CATEGORIAS_BASE.otros;
  const otros = uno('categorias', 'c-otros');
  const orden = Math.max(0, ...todos('categorias').filter((c) => c.id !== 'c-otros').map((c) => c.orden || 0)) + 1;
  put('categorias', { id: cid, nombre: base[0], icono: base[1], orden: clave === 'otros' ? 999 : orden });
  if (otros && clave !== 'otros' && (otros.orden || 0) <= orden) put('categorias', { ...otros, orden: orden + 1 });
  return cid;
}

const slugId = (s) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const capitalizar = (s) => { const t = s.trim().replace(/\s+/g, ' '); return t ? t[0].toUpperCase() + t.slice(1) : t; };

/**
 * Crea un producto categorizado solo (o devuelve el que ya existe con ese nombre).
 * El id sale del nombre, así dos celulares que crean lo mismo a la vez no lo duplican.
 */
export function crearProductoAuto(nombre, { categoria, unidad } = {}) {
  nombre = capitalizar(nombre);
  const existente = todos('productos').find((p) => norm(p.nombre) === norm(nombre));
  if (existente) {
    if (existente.archivado) put('productos', { ...existente, archivado: 0 });
    return uno('productos', existente.id);
  }
  const c = categoria ? { categoria, unidad } : clasificar(nombre);
  const p = { id: 'p-' + (slugId(nombre) || uid('')), nombre, categoria_id: asegurarCategoria(c.categoria), unidad: c.unidad || 'unid.', frecuencia_dias: null, archivado: 0 };
  put('productos', p);
  return p;
}

const unicos = (arr) => arr.filter((x, i) => arr.findIndex((y) => norm(y) === norm(x)) === i);
const hojaEl = () => document.querySelector('#hojas .hoja');
const enHoja = (sel) => document.querySelector('#hojas ' + sel);

function marcarUno(contenedor, valor) {
  $$('[data-v]', contenedor).forEach((b) => b.classList.toggle('on', b.dataset.v === String(valor)));
}

/* ---------- Comprado / registrar / editar compra ---------- */
export function hojaComprado({ pid = null, itemId = null, compraId = null } = {}) {
  const e = getEstado();
  const compra = compraId ? e.compras[compraId] : null;
  pid = compra ? compra.producto_id : pid;
  const p = e.productos[pid];
  const item = itemId ? e.lista[itemId] : null;
  const nombre = p ? p.nombre : (compra && compra.producto) || 'Producto';
  const unidad = (compra && compra.unidad) || (p && p.unidad) || 'unid.';
  const hoy = hoyStr();
  const st = statsProducto(e, pid, hoy);
  const ref = st.compras.find((c) => (!compra || c.id !== compra.id) && tienePrecio(c) && Number(c.cantidad) > 0);
  const cantidad = compra ? compra.cantidad : (item && item.cantidad) || 1;
  const fecha = compra ? compra.fecha : hoy;
  const seg = fecha === hoy ? 'hoy' : fecha === sumarDias(hoy, -1) ? 'ayer' : 'otra';
  const tiendas = unicos([...tiendasRecientes(e), 'Mercado', 'Bodega', 'Supermercado']).slice(0, 7);
  const precio = compra && tienePrecio(compra) ? String(compra.precio) : '';

  const html = `${cabHoja(compra ? 'Editar compra' : 'Compra')}
  <div class="hoja-cuerpo" data-pid="${esc(pid)}" data-item="${esc(itemId || '')}" data-compra="${esc(compraId || '')}">
    <div class="heroe-hoja"><span class="emo">${esc(catDeProducto(p).icono)}</span><h2>${esc(nombre)}</h2></div>
    <label class="etq" for="fPrecio">¿Cuánto pagaste en total?</label>
    <div class="dinero"><span>S/</span><input id="fPrecio" inputmode="decimal" placeholder="0.00" autocomplete="off" value="${esc(precio)}"></div>
    ${ref ? `<div class="pista"><span>La última vez: ${money(Number(ref.precio))} por ${esc(conUnidad(ref.cantidad, ref.unidad || unidad))} (${fechaCorta(ref.fecha)})</span>
      <button class="chip chip-azul" data-act="usarPrecio" data-unit="${Number(ref.precio) / Number(ref.cantidad)}" id="btnUsar">Usar</button></div>`
    : '<p class="pista">¿No sabes el precio? Déjalo en blanco y lo completas después.</p>'}
    <p class="error" id="errPrecio" hidden>Escribe solo números, por ejemplo 12.50</p>
    <label class="etq">Cantidad</label>
    ${pasoHtml(cantidad, unidad)}
    <label class="etq">¿Cuándo?</label>
    <div class="seg" id="segFecha">
      <button data-act="fechaSeg" data-v="hoy">Hoy</button><button data-act="fechaSeg" data-v="ayer">Ayer</button><button data-act="fechaSeg" data-v="otra">Otro día</button>
    </div>
    <input type="date" class="campo mt" id="fFecha" value="${fecha}" max="${hoy}" ${seg === 'otra' ? '' : 'hidden'} aria-label="Fecha de compra">
    <label class="etq" for="fTienda">¿Dónde? <span class="opc">(opcional)</span></label>
    <div class="chips" id="chipsTienda">${tiendas.map((t) => `<button class="chip" data-act="elegirTienda" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <input class="campo mt" id="fTienda" placeholder="Escribe la tienda" value="${esc((compra && compra.tienda) || '')}" autocomplete="off">
    <button class="btn btn-verde mt2" data-act="guardarCompra">${ico.check} Guardar compra</button>
    ${compra ? `<p class="pista sola centro">Anotada el ${esc(fechaHoraTexto(compra.registrado) || fechaCorta(compra.fecha))}${compra.comprado_por ? ' por ' + esc(compra.comprado_por) : ''}</p>
    <button class="btn btn-gris rojo mt" data-act="borrarCompra">Eliminar esta compra</button>` : ''}
  </div>`;

  abrirHoja(html, {
    cerrar: render,
    montar: (h) => {
      marcarUno(h.querySelector('#segFecha'), seg);
      marcarTiendaActual();
      actualizarUsar();
      h.addEventListener('input', (ev) => {
        if (ev.target.id === 'fPrecio') enHoja('#errPrecio').hidden = true;
        if (ev.target.id === 'fCant') actualizarUsar();
        if (ev.target.id === 'fTienda') marcarTiendaActual();
      });
    }
  });
}

function pasoHtml(cantidad, unidad) {
  return `<div class="paso">
    <button data-act="pasoMenos" aria-label="Menos">−</button>
    <input id="fCant" inputmode="decimal" value="${fmtCant(Number(cantidad))}" aria-label="Cantidad" autocomplete="off">
    <button data-act="pasoMas" aria-label="Más">+</button>
    <span class="uni">${esc(unidad)}</span>
  </div>`;
}

function actualizarUsar() {
  const b = enHoja('#btnUsar');
  if (!b) return;
  const q = parseCantidad(enHoja('#fCant').value);
  const total = Number(b.dataset.unit) * (Number.isNaN(q) ? 1 : q);
  b.textContent = 'Usar ' + money(Math.round(total * 100) / 100);
  b.dataset.total = (Math.round(total * 100) / 100).toFixed(2);
}

function marcarTiendaActual() {
  const v = norm(enHoja('#fTienda').value);
  $$('#chipsTienda .chip', hojaEl()).forEach((c) => c.classList.toggle('on', !!v && norm(c.dataset.v) === v));
}

function deshacerCon(antes) {
  // antes: lista de [tabla, id, filaAnteriorONull]
  return () => lote(() => antes.forEach(([t, id, fila]) => (fila ? put(t, fila) : del(t, id))));
}

registrar({
  usarPrecio(el) {
    enHoja('#fPrecio').value = el.dataset.total;
    enHoja('#errPrecio').hidden = true;
  },
  pasoMenos() {
    const inp = enHoja('#fCant');
    const q = parseCantidad(inp.value);
    inp.value = fmtCant(Number.isNaN(q) ? 1 : Math.max(q > 1 ? q - 1 : q, Math.min(q, 1)));
    actualizarUsar();
  },
  pasoMas() {
    const inp = enHoja('#fCant');
    const q = parseCantidad(inp.value);
    inp.value = fmtCant(Number.isNaN(q) ? 1 : Math.round((q + 1) * 1000) / 1000);
    actualizarUsar();
  },
  fechaSeg(el) {
    const v = el.dataset.v;
    marcarUno(enHoja('#segFecha'), v);
    const f = enHoja('#fFecha');
    const hoy = hoyStr();
    f.hidden = v !== 'otra';
    if (v === 'hoy') f.value = hoy;
    if (v === 'ayer') f.value = sumarDias(hoy, -1);
    if (v === 'otra') { f.focus(); try { f.showPicker && f.showPicker(); } catch { /* no soportado */ } }
  },
  elegirTienda(el) {
    const inp = enHoja('#fTienda');
    inp.value = el.classList.contains('on') ? '' : el.dataset.v;
    marcarTiendaActual();
  },
  guardarCompra() {
    const cuerpo = enHoja('.hoja-cuerpo');
    const { pid, item: itemId, compra: compraId } = cuerpo.dataset;
    const precio = parsePrecio(enHoja('#fPrecio').value);
    if (Number.isNaN(precio)) { enHoja('#errPrecio').hidden = false; enHoja('#fPrecio').focus(); return; }
    let cantidad = parseCantidad(enHoja('#fCant').value);
    if (Number.isNaN(cantidad)) cantidad = 1;
    const hoy = hoyStr();
    let fecha = enHoja('#fFecha').value || hoy;
    if (fecha > hoy) fecha = hoy;
    const e = getEstado();
    const p = e.productos[pid];
    const previa = compraId ? e.compras[compraId] : null;
    const item = itemId ? e.lista[itemId] : null;
    const compra = {
      ...(previa || {}),
      id: compraId || uid('k'),
      fecha,
      producto_id: pid,
      producto: p ? p.nombre : (previa && previa.producto) || '',
      categoria: p ? catDeProducto(p).nombre : (previa && previa.categoria) || '',
      cantidad,
      unidad: (p && p.unidad) || (previa && previa.unidad) || 'unid.',
      precio,
      tienda: enHoja('#fTienda').value.trim().slice(0, 60),
      comprado_por: previa ? previa.comprado_por : miNombre(),
      // Fecha y hora en que se anotó la compra: se pone una sola vez y no cambia al editar.
      registrado: (previa && previa.registrado) || ahoraTexto()
    };
    lote(() => {
      put('compras', compra);
      if (item) del('lista', item.id);
    });
    vibrar();
    cerrarHoja();
    const deshacer = deshacerCon([['compras', compra.id, previa], ...(item ? [['lista', item.id, item]] : [])]);
    aviso(`${esc(compra.producto || 'Compra')}: ${previa ? 'cambios guardados' : 'compra guardada'} ✓`, { deshacer });
  },
  borrarCompra() {
    const id = enHoja('.hoja-cuerpo').dataset.compra;
    const previa = uno('compras', id);
    if (!previa) return;
    del('compras', id);
    cerrarHoja();
    aviso('Compra eliminada', { deshacer: deshacerCon([['compras', id, previa]]) });
  }
});

/* ---------- Ítem de la lista ---------- */
export function hojaItem(itemId) {
  const item = uno('lista', itemId);
  if (!item) return;
  const p = uno('productos', item.producto_id);
  const html = `${cabHoja('En la lista', { izq: 'Cerrar' })}
  <div class="hoja-cuerpo" data-item="${esc(itemId)}">
    <div class="heroe-hoja"><span class="emo">${esc(catDeProducto(p).icono)}</span><h2>${esc(p ? p.nombre : 'Producto')}</h2>
    ${item.agregado_por ? `<p class="sub">Lo agregó ${esc(item.agregado_por)}</p>` : ''}</div>
    <label class="etq">Cantidad</label>
    ${pasoHtml(item.cantidad || 1, (p && p.unidad) || 'unid.')}
    <label class="etq" for="fNota">Nota <span class="opc">(opcional)</span></label>
    <input class="campo" id="fNota" maxlength="80" placeholder="Ej.: la marca de siempre" value="${esc(item.nota || '')}" autocomplete="off">
    <button class="btn btn-azul mt2" data-act="guardarItem">Guardar cambios</button>
    <button class="btn btn-verde-suave mt" data-act="comprarDesdeItem">${ico.check} Ya lo compré</button>
    <button class="btn btn-gris rojo mt" data-act="quitarItem">Quitar de la lista</button>
  </div>`;
  abrirHoja(html, { cerrar: render });
}

registrar({
  guardarItem() {
    const id = enHoja('.hoja-cuerpo').dataset.item;
    const item = uno('lista', id);
    if (!item) return cerrarHoja();
    const inp = enHoja('#fCant');
    let cantidad = parseCantidad(inp.value);
    const sinIndicar = item.cantidad === null || item.cantidad === undefined || item.cantidad === '';
    if (Number.isNaN(cantidad) || (sinIndicar && inp.value === inp.defaultValue)) cantidad = sinIndicar ? null : item.cantidad;
    put('lista', { ...item, cantidad, nota: enHoja('#fNota').value.trim() });
    cerrarHoja();
  },
  comprarDesdeItem() {
    const id = enHoja('.hoja-cuerpo').dataset.item;
    const item = uno('lista', id);
    if (!item) return;
    let cantidad = parseCantidad(enHoja('#fCant').value);
    if (!Number.isNaN(cantidad) && cantidad !== item.cantidad) put('lista', { ...item, cantidad });
    hojaComprado({ pid: item.producto_id, itemId: id });
  },
  quitarItem() {
    const id = enHoja('.hoja-cuerpo').dataset.item;
    const item = uno('lista', id);
    if (!item) return;
    del('lista', id);
    cerrarHoja();
    aviso('Quitado de la lista', { deshacer: () => put('lista', item) });
  }
});

/* ---------- Agregar a la lista / elegir producto para registrar compra ---------- */
export function hojaAgregar(modo = 'lista') {
  ui.qAgregar = '';
  const html = `${cabHoja(modo === 'lista' ? 'Agregar' : 'Registrar compra',
    modo === 'lista' ? { izq: '', der: 'Listo', accionDer: 'cerrarHoja' } : { izq: 'Cancelar' })}
  <div class="hoja-buscar"><label class="buscar">${ico.buscar}
    <input id="qAgregar" type="search" placeholder="Buscar o escribir uno nuevo" autocomplete="off" enterkeyhint="search" aria-label="Buscar producto"></label></div>
  <div class="hoja-cuerpo" id="resAgregar" data-modo="${modo}">${resultadosAgregar(modo)}</div>`;
  abrirHoja(html, {
    alta: true,
    cerrar: render,
    montar: (h) => {
      h.querySelector('#qAgregar').addEventListener('input', (ev) => {
        ui.qAgregar = ev.target.value;
        const res = h.querySelector('#resAgregar');
        res.innerHTML = resultadosAgregar(modo);
        res.scrollTop = 0;
      });
    }
  });
}

function filaAgregar(p, modo, sub = '') {
  const en = !!itemDeProducto(p.id);
  const act = modo === 'lista' ? 'toggleAgregar' : 'elegirParaCompra';
  const marca = modo === 'lista'
    ? `<span class="marca${en ? ' on' : ''}">${en ? ico.check : ico.mas}</span>`
    : `<span class="chev">${ico.der}</span>`;
  return `<li><button class="fila fila-btn" data-act="${act}" data-pid="${esc(p.id)}" aria-pressed="${en}">
    <span class="fila-txt"><span class="fila-t">${esc(p.nombre)}</span>${sub ? `<span class="fila-s">${sub}</span>` : ''}</span>${marca}</button></li>`;
}

function resultadosAgregar(modo) {
  const e = getEstado();
  const hoy = hoyStr();
  const q = norm(ui.qAgregar);
  const activos = productosActivos();
  let html = '';
  if (q) {
    const hits = activos.filter((p) => norm(p.nombre).includes(q))
      .sort((a, b) => Number(!norm(a.nombre).startsWith(q)) - Number(!norm(b.nombre).startsWith(q)) || a.nombre.localeCompare(b.nombre));
    // Si lo escrito es un sinónimo o una marca de algo que ya está en el catálogo ("leche gloria" → Leche evaporada), se ofrece primero.
    const reconocido = clasificar(ui.qAgregar).entrada;
    const equivalente = reconocido && activos.find((p) => norm(p.nombre) === norm(reconocido.nombre));
    if (equivalente && !hits.includes(equivalente)) {
      // Lo que empieza igual a lo escrito va primero (quien escribe "ace" busca aceite, no la marca Ace).
      const tras = hits.filter((p) => norm(p.nombre).startsWith(q)).length;
      hits.splice(tras, 0, equivalente);
    }
    if (hits.length) html += `<ul class="grupo">${hits.map((p) => filaAgregar(p, modo, `${esc(catDeProducto(p).icono)} ${esc(catDeProducto(p).nombre)}`)).join('')}</ul>`;
    const exacto = activos.some((p) => norm(p.nombre) === q);
    const existentes = new Set(todos('productos').filter((p) => !p.archivado).map((p) => norm(p.nombre)));
    const sugeridos = sugerir(ui.qAgregar, existentes);
    if (sugeridos.length) {
      html += `<h3 class="sec">✨ Sugerencias</h3><ul class="grupo">${sugeridos.map((s) => {
        const base = CATEGORIAS_BASE[s.categoria];
        return `<li><button class="fila fila-btn" data-act="agregarSugerencia" data-nombre="${esc(s.nombre)}" data-modo="${modo}">
          <span class="fila-txt"><span class="fila-t">${esc(s.nombre)}</span><span class="fila-s">${esc(base[1])} ${esc(base[0])}</span></span>
          <span class="marca">${ico.mas}</span></button></li>`;
      }).join('')}</ul>`;
    }
    if (!exacto && !sugeridos.some((s) => norm(s.nombre) === q)) {
      const c = clasificar(ui.qAgregar);
      const base = CATEGORIAS_BASE[c.categoria];
      html += `<ul class="grupo"><li class="fila-crear"><button class="fila fila-btn crear" data-act="crearRapido" data-modo="${modo}">
        <span class="marca on azul">${ico.mas}</span><span class="fila-txt"><span class="fila-t">Crear «${esc(ui.qAgregar.trim())}»</span>
        <span class="fila-s">Se guarda en ${esc(base[1])} ${esc(base[0])}</span></span></button>
        <button class="link-chico cambiar" data-act="crearDesdeBusqueda" data-modo="${modo}">Cambiar</button></li></ul>`;
    }
    return html;
  }
  if (modo === 'lista') {
    const toca = porComprar(e, hoy);
    if (toca.length) {
      html += `<h3 class="sec">⏰ Ya toca comprar</h3><ul class="grupo">${toca.map(({ p, s }) => filaAgregar(p, modo, `Lo compraste ${haceDias(s.diasDesde).toLowerCase()}`)).join('')}</ul>`;
    }
  }
  const frec = frecuentes(e, hoy);
  if (frec.length) html += `<h3 class="sec">⭐ Los de siempre</h3><ul class="grupo">${frec.map((p) => filaAgregar(p, modo)).join('')}</ul>`;
  for (const c of categoriasOrdenadas()) {
    const ps = activos.filter((p) => p.categoria_id === c.id).sort((a, b) => a.nombre.localeCompare(b.nombre));
    if (!ps.length) continue;
    html += `<h3 class="sec">${esc(c.icono)} ${esc(c.nombre)}</h3><ul class="grupo">${ps.map((p) => filaAgregar(p, modo)).join('')}</ul>`;
  }
  const sinCat = activos.filter((p) => !e.categorias[p.categoria_id]);
  if (sinCat.length) html += `<h3 class="sec">📦 Otros</h3><ul class="grupo">${sinCat.map((p) => filaAgregar(p, modo)).join('')}</ul>`;
  return html + '<p class="pie-hoja">¿No está? Escríbelo arriba: la app lo reconoce y lo pone en su categoría.</p>';
}

registrar({
  toggleAgregar(el) {
    const pid = el.dataset.pid;
    const item = itemDeProducto(pid);
    if (item) del('lista', item.id);
    else agregarALista(pid);
    vibrar();
    // Actualiza todas las filas de ese producto (puede salir en "Los de siempre" y en su categoría).
    const en = !item;
    $$(`#resAgregar [data-pid="${CSS.escape(pid)}"]`).forEach((b) => {
      b.setAttribute('aria-pressed', String(en));
      const m = b.querySelector('.marca');
      m.classList.toggle('on', en);
      m.innerHTML = en ? ico.check : ico.mas;
    });
  },
  elegirParaCompra(el) {
    hojaComprado({ pid: el.dataset.pid });
  },
  agregarSugerencia(el) {
    const s = clasificar(el.dataset.nombre);
    const p = crearProductoAuto(el.dataset.nombre, s.entrada ? { categoria: s.entrada.categoria, unidad: s.entrada.unidad } : {});
    trasCrear(p, el.dataset.modo);
  },
  crearRapido(el) {
    const p = crearProductoAuto(ui.qAgregar);
    trasCrear(p, el.dataset.modo);
  },
  crearDesdeBusqueda(el) {
    const modo = el.dataset.modo;
    hojaFormProducto({
      nombre: ui.qAgregar.trim(),
      alGuardar: (p) => {
        if (modo === 'lista') {
          agregarALista(p.id);
          aviso(`${esc(p.nombre)} agregado a la lista ✓`);
          hojaAgregar('lista');
        } else {
          hojaComprado({ pid: p.id });
        }
      }
    });
  }
});

function trasCrear(p, modo) {
  vibrar();
  if (modo === 'lista') {
    agregarALista(p.id);
    const c = catDeProducto(p);
    aviso(`${esc(p.nombre)} agregado a la lista · ${esc(c.icono)} ${esc(c.nombre)}`);
    hojaAgregar('lista');
  } else {
    hojaComprado({ pid: p.id });
  }
}

/* ---------- Detalle de producto ---------- */
const FRECUENCIAS = [[null, 'Automático'], [7, 'Cada semana'], [15, 'Cada 2 semanas'], [30, 'Cada mes'], [60, 'Cada 2 meses'], [0, 'Sin aviso']];

export function hojaProducto(pid) {
  const e = getEstado();
  const p = e.productos[pid];
  if (!p) return;
  const hoy = hoyStr();
  const s = statsProducto(e, pid, hoy);
  const cat = catDeProducto(p);
  const en = itemDeProducto(pid);
  const fd = p.frecuencia_dias === undefined ? null : p.frecuencia_dias;
  const ultimas = s.compras.slice(0, 8);

  const html = `${cabHoja('', { izq: 'Cerrar', der: 'Editar', accionDer: 'editarProducto' })}
  <div class="hoja-cuerpo" data-pid="${esc(pid)}">
    <div class="heroe-hoja"><span class="emo">${esc(cat.icono)}</span><h2>${esc(p.nombre)}</h2>
      <p class="sub">${esc(cat.nombre)} · por ${esc(p.unidad || 'unid.')}</p></div>
    <div class="stats">
      <div class="stat"><small>Última compra</small><b>${s.ultima ? haceDias(s.diasDesde) : 'Nunca'}</b>${s.ultima ? `<small>${fechaCorta(s.ultima.fecha)}</small>` : ''}</div>
      <div class="stat"><small>Último precio</small><b>${s.ultimoP ? money(Number(s.ultimoP.precio)) : '—'}</b>${s.ultimoP ? `<small>por ${esc(conUnidad(s.ultimoP.cantidad, s.ultimoP.unidad || p.unidad))}</small>` : ''}</div>
      <div class="stat"><small>Precio promedio</small><b>${s.promUnit !== null ? money(Math.round(s.promUnit * 100) / 100) : '—'}</b>${s.promUnit !== null ? `<small>por ${esc(p.unidad || 'unid.')}</small>` : ''}</div>
      <div class="stat"><small>Veces comprado</small><b>${s.veces}</b></div>
    </div>
    <label class="etq">¿Cada cuánto lo compras?</label>
    <div class="chips" id="chipsFrec">${FRECUENCIAS.map(([v, t]) => `<button class="chip${v === fd ? ' on' : ''}" data-act="elegirFrecuencia" data-v="${v === null ? '' : v}">${t}</button>`).join('')}</div>
    <p class="pista sola">${textoRecordatorio(s, fd, hoy)}</p>
    ${ultimas.length ? `<label class="etq">Últimas compras</label><ul class="grupo">${ultimas.map((c) => `<li><button class="fila fila-btn" data-act="editarCompra" data-id="${esc(c.id)}">
      <span class="fila-txt"><span class="fila-t">${fechaCorta(c.fecha)}${c.fecha.slice(0, 4) !== hoy.slice(0, 4) ? ' ' + c.fecha.slice(0, 4) : ''}${c.registrado && c.registrado.startsWith(c.fecha) ? ' · ' + horaTexto(c.registrado) : ''}</span>
      <span class="fila-s">${esc(conUnidad(c.cantidad, c.unidad))}${c.tienda ? ' · ' + esc(c.tienda) : ''}${c.comprado_por ? ' · ' + esc(c.comprado_por) : ''}</span></span>
      ${tienePrecio(c) ? `<span class="precio">${money(Number(c.precio))}</span>` : '<span class="sin-precio">Sin precio</span>'}</button></li>`).join('')}</ul>` : ''}
    ${en ? `<button class="btn btn-gris mt2" data-act="quitarDeListaDetalle">${ico.check} Está en la lista · Quitar</button>`
    : `<button class="btn btn-azul mt2" data-act="agregarDesdeDetalle">${ico.mas} Agregar a la lista</button>`}
    <button class="btn btn-verde-suave mt" data-act="comprarDesdeDetalle">Registrar una compra</button>
  </div>`;
  abrirHoja(html, { alta: true, cerrar: render });
}

function textoRecordatorio(s, fd, hoy) {
  if (fd === 0) return 'No te recordaremos este producto.';
  let base = '';
  if (fd) base = `Te lo recordamos ${cadaCuanto(fd)}.`;
  else if (s.intervalo) base = `Según tus compras, lo compras cada ${s.intervalo} días aprox.`;
  else return 'En automático: cuando lo hayas comprado 3 veces, la app calcula cada cuánto te toca.';
  if (!s.ultima) return base + ' Empezará a contar desde tu primera compra.';
  if (s.faltan <= 0) return base + ' <b>Ya toca comprarlo.</b>';
  return base + ` Te avisaremos ${s.faltan === 1 ? 'mañana' : `el ${fechaCorta(sumarDias(hoy, s.faltan))}`}.`;
}

registrar({
  elegirFrecuencia(el) {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    const p = uno('productos', pid);
    if (!p) return;
    const v = el.dataset.v === '' ? null : Number(el.dataset.v);
    put('productos', { ...p, frecuencia_dias: v });
    hojaProducto(pid);
  },
  editarCompra(el) { hojaComprado({ compraId: el.dataset.id }); },
  agregarDesdeDetalle() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    agregarALista(pid);
    vibrar();
    aviso(`${esc(uno('productos', pid).nombre)} agregado a la lista ✓`);
    hojaProducto(pid);
  },
  quitarDeListaDetalle() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    const item = itemDeProducto(pid);
    if (item) del('lista', item.id);
    hojaProducto(pid);
  },
  comprarDesdeDetalle() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    const item = itemDeProducto(pid);
    hojaComprado({ pid, itemId: item ? item.id : null });
  },
  editarProducto() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    hojaFormProducto({ pid, alGuardar: (p) => hojaProducto(p.id) });
  }
});

/* ---------- Crear / editar producto ---------- */
let alGuardarProducto = null;

export function hojaFormProducto({ pid = null, nombre = '', categoriaId = null, alGuardar = null } = {}) {
  const p = pid ? uno('productos', pid) : null;
  alGuardarProducto = alGuardar;
  // Categorías existentes + las del diccionario que aún no se usan (se crean al guardar).
  const cats = categoriasOrdenadas();
  for (const [clave, [n, icono, orden]] of Object.entries(CATEGORIAS_BASE)) {
    if (!cats.some((c) => c.id === 'c-' + clave)) cats.push({ id: 'c-' + clave, nombre: n, icono, orden: 900 + orden });
  }
  const auto = !p && !categoriaId ? clasificar(nombre) : null;
  const cat = (p && p.categoria_id) || categoriaId || (auto && nombre ? 'c-' + auto.categoria : 'c-otros');
  const uni = (p && p.unidad) || (auto && nombre ? auto.unidad : 'unid.');
  const html = `${cabHoja(p ? 'Editar producto' : 'Producto nuevo', { der: 'Guardar', accionDer: 'guardarProducto' })}
  <div class="hoja-cuerpo" data-pid="${esc(pid || '')}">
    <label class="etq" for="fNombre">Nombre</label>
    <input class="campo" id="fNombre" maxlength="60" value="${esc(p ? p.nombre : nombre)}" placeholder="Ej.: Arroz" autocomplete="off">
    <p class="error" id="errNombre" hidden></p>
    <label class="etq">Categoría ${p ? '' : '<span class="opc">(se elige sola al escribir)</span>'}</label>
    <div class="chips" id="chipsCat">${cats.map((c) => `<button class="chip" data-act="elegirChip" data-v="${esc(c.id)}">${esc(c.icono)} ${esc(c.nombre)}</button>`).join('')}</div>
    <label class="etq">Se compra por</label>
    <div class="chips" id="chipsUni">${UNIDADES.map((u) => `<button class="chip" data-act="elegirChip" data-v="${esc(u)}">${esc(u)}</button>`).join('')}</div>
    <button class="btn btn-azul mt2" data-act="guardarProducto">Guardar</button>
    ${p && esAdmin() ? '<button class="btn btn-gris rojo mt" data-act="borrarProducto">Eliminar producto</button>' : ''}
  </div>`;
  abrirHoja(html, {
    alta: true,
    cerrar: render,
    montar: (h) => {
      marcarUno(h.querySelector('#chipsCat'), cats.some((c) => c.id === cat) ? cat : 'c-otros');
      marcarUno(h.querySelector('#chipsUni'), UNIDADES.includes(uni) ? uni : 'unid.');
      if (p) return;
      // Mientras se escribe, la app propone categoría y unidad (si la persona no las eligió a mano).
      h.querySelector('#chipsCat').addEventListener('click', () => { h.dataset.catManual = '1'; });
      h.querySelector('#chipsUni').addEventListener('click', () => { h.dataset.uniManual = '1'; });
      h.querySelector('#fNombre').addEventListener('input', (ev) => {
        const c = clasificar(ev.target.value);
        if (!h.dataset.catManual) marcarUno(h.querySelector('#chipsCat'), 'c-' + c.categoria);
        if (!h.dataset.uniManual) marcarUno(h.querySelector('#chipsUni'), c.unidad);
      });
    }
  });
}

registrar({
  elegirChip(el) { marcarUno(el.parentElement, el.dataset.v); },
  guardarProducto() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    const nombre = enHoja('#fNombre').value.trim().replace(/\s+/g, ' ');
    const err = enHoja('#errNombre');
    if (!nombre) { err.textContent = 'Escribe el nombre del producto.'; err.hidden = false; return; }
    const repetido = productosActivos().find((x) => x.id !== pid && norm(x.nombre) === norm(nombre));
    const cb = alGuardarProducto;
    if (repetido && !pid) {
      // Ya existe: se usa el que hay en vez de duplicarlo.
      if (cb) cb(repetido); else { cerrarHoja(); aviso(`«${esc(repetido.nombre)}» ya estaba en tus productos`); }
      return;
    }
    if (repetido) { err.textContent = `Ya tienes un producto llamado «${repetido.nombre}».`; err.hidden = false; return; }
    let categoria_id = (enHoja('#chipsCat .on') || {}).dataset?.v || 'c-otros';
    if (!uno('categorias', categoria_id)) categoria_id = asegurarCategoria(categoria_id.replace(/^c-/, ''));
    const unidad = (enHoja('#chipsUni .on') || {}).dataset?.v || 'unid.';
    const previo = pid ? uno('productos', pid) : null;
    const p = { frecuencia_dias: null, archivado: 0, ...(previo || {}), id: pid || ('p-' + (slugId(nombre) || uid(''))), nombre, categoria_id, unidad };
    put('productos', p);
    if (cb) cb(p);
    else { cerrarHoja(); aviso(`${esc(nombre)} guardado ✓`); }
  },
  borrarProducto() {
    const pid = enHoja('.hoja-cuerpo').dataset.pid;
    const p = uno('productos', pid);
    if (!p) return;
    const item = itemDeProducto(pid);
    const tieneCompras = todos('compras').some((c) => c.producto_id === pid);
    lote(() => {
      if (item) del('lista', item.id);
      // Si ya tiene compras, se archiva para no perder la historia de gastos.
      if (tieneCompras) put('productos', { ...p, archivado: 1 });
      else del('productos', pid);
    });
    cerrarHoja();
    aviso(`${esc(p.nombre)} eliminado`, { deshacer: () => lote(() => { put('productos', { ...p, archivado: 0 }); if (item) put('lista', item); }) });
  }
});

/* ---------- Categorías ---------- */
export function hojaCategorias() {
  const cats = categoriasOrdenadas();
  const cuenta = (cid) => productosActivos().filter((p) => p.categoria_id === cid).length;
  const html = `${cabHoja('Categorías', { izq: 'Cerrar', der: 'Nueva', accionDer: 'nuevaCategoria' })}
  <div class="hoja-cuerpo">
    <ul class="grupo">${cats.map((c) => `<li><button class="fila fila-btn" data-act="editarCategoria" data-id="${esc(c.id)}">
      <span class="emo-fila">${esc(c.icono)}</span><span class="fila-txt"><span class="fila-t">${esc(c.nombre)}</span>
      <span class="fila-s">${cuenta(c.id)} productos</span></span><span class="chev">${ico.der}</span></button></li>`).join('')}</ul>
    <button class="btn btn-gris" data-act="nuevaCategoria">${ico.mas} Nueva categoría</button>
  </div>`;
  abrirHoja(html, { alta: true });
}

function hojaFormCategoria(cid = null) {
  const c = cid ? uno('categorias', cid) : null;
  const html = `${cabHoja(c ? 'Editar categoría' : 'Nueva categoría', { der: 'Guardar', accionDer: 'guardarCategoria' })}
  <div class="hoja-cuerpo" data-id="${esc(cid || '')}">
    <label class="etq" for="fCatNombre">Nombre</label>
    <input class="campo" id="fCatNombre" maxlength="40" value="${esc(c ? c.nombre : '')}" placeholder="Ej.: Mascotas" autocomplete="off">
    <p class="error" id="errCat" hidden>Escribe un nombre.</p>
    <label class="etq">Ícono</label>
    <div class="iconos" id="chipsIco">${ICONOS_CATEGORIA.map((i) => `<button class="chip-ico" data-act="elegirChip" data-v="${i}">${i}</button>`).join('')}</div>
    <button class="btn btn-azul mt2" data-act="guardarCategoria">Guardar</button>
    ${c && cid !== 'c-otros' ? '<button class="btn btn-gris rojo mt" data-act="borrarCategoria">Eliminar categoría</button><p class="pista sola">Sus productos pasan a «Otros».</p>' : ''}
  </div>`;
  abrirHoja(html, { alta: true, montar: (h) => marcarUno(h.querySelector('#chipsIco'), c ? c.icono : '📦') });
}

registrar({
  nuevaCategoria() { hojaFormCategoria(); },
  editarCategoria(el) { hojaFormCategoria(el.dataset.id); },
  guardarCategoria() {
    const cid = enHoja('.hoja-cuerpo').dataset.id;
    const nombre = enHoja('#fCatNombre').value.trim();
    if (!nombre) { enHoja('#errCat').hidden = false; return; }
    const icono = (enHoja('#chipsIco .on') || {}).dataset?.v || '📦';
    const previa = cid ? uno('categorias', cid) : null;
    const orden = previa ? previa.orden : Math.max(0, ...todos('categorias').filter((c) => c.id !== 'c-otros').map((c) => c.orden || 0)) + 1;
    put('categorias', { ...(previa || {}), id: cid || uid('c'), nombre, icono, orden });
    if (!previa) {
      // "Otros" siempre al final
      const otros = uno('categorias', 'c-otros');
      if (otros && otros.orden <= orden) put('categorias', { ...otros, orden: orden + 1 });
    }
    hojaCategorias();
  },
  borrarCategoria() {
    const cid = enHoja('.hoja-cuerpo').dataset.id;
    if (!uno('categorias', 'c-otros')) put('categorias', { ...SIN_CAT, orden: 999 });
    lote(() => {
      todos('productos').filter((p) => p.categoria_id === cid).forEach((p) => put('productos', { ...p, categoria_id: 'c-otros' }));
      del('categorias', cid);
    });
    hojaCategorias();
  }
});
