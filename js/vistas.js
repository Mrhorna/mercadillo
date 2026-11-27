// Las cuatro pestañas: Lista, Productos, Gastos y Ajustes.
import {
  getEstado, todos, uno, put, del, getYo, setYo, syncInfo, sincronizar, desconectar, enlaceFamiliar,
  conectar, urlValida, comprasLocales, usuarios, usuarioActual, miNombre, esAdmin, elegirUsuario, guardarLetra
} from './store.js';
import { porComprar, statsProducto, resumenMes, tendencia, escala, indicePorProducto, nombreDe, categoriaDe, tienePrecio } from './analytics.js';
import { esc, money, hoyStr, haceDias, fmtCant, conUnidad, horaTexto, fechaHoraTexto, mesDe, moverMes, tituloMes, nombreMes, mesCorto, fechaLarga, pct, cap, norm, uid } from './util.js';
import { ui, registrar, render, ico, aviso, abrirHoja, cerrarHoja, cabHoja, vibrar, $, aplicarLetra, avatar, VISTA_PREVIA } from './ui.js';
import { mostrarQuien } from './bienvenida.js';
import {
  hojaComprado, hojaItem, hojaAgregar, hojaProducto, hojaFormProducto, hojaCategorias,
  catDeProducto, categoriasOrdenadas, productosActivos, itemDeProducto, agregarALista, itemsDeLista
} from './hojas.js';

const botonNav = (act, label, icono = ico.mas) => `<button class="btn-nav" data-act="${act}" aria-label="${label}">${icono}</button>`;

/* =================== LISTA =================== */
export function vistaLista() {
  const e = getEstado();
  const hoy = hoyStr();
  const yo = miNombre();
  const items = itemsDeLista();
  const toca = porComprar(e, hoy);
  let html = `<div class="contenido">
    <button class="btn btn-azul btn-grande" data-act="abrirAgregar">${ico.mas} Agregar productos</button>`;

  if (toca.length) {
    const vis = toca.slice(0, 6);
    html += `<section class="tarjeta toca" aria-label="Recordatorios">
      <div class="toca-cab"><span class="toca-ico" aria-hidden="true">⏰</span><div><b>Ya toca comprar</b>
      <p>Según cada cuánto lo compras</p></div></div>
      <ul>${vis.map(({ p, s }) => `<li class="toca-f"><div class="toca-txt"><b>${esc(p.nombre)}</b>
        <span>Lo compraste ${haceDias(s.diasDesde).toLowerCase()}</span></div>
        <button class="btn-chico" data-act="agregarRecordado" data-pid="${esc(p.id)}">${ico.mas} Agregar</button></li>`).join('')}</ul>
      ${toca.length > 1 ? `<button class="btn btn-naranja-suave" data-act="agregarTodosRecordados">Agregar ${toca.length === 2 ? 'los dos' : `los ${toca.length}`} a la lista</button>` : ''}
    </section>`;
  }

  const compradoHoy = todos('compras').filter((c) => c.fecha === hoy).sort((a, b) => String(b.registrado || '').localeCompare(String(a.registrado || '')) || (b.actualizado || 0) - (a.actualizado || 0));
  if (!items.length && compradoHoy.length) {
    html += `<div class="vacio"><div class="emo">🎉</div><b>¡Se compró todo!</b><p>La lista quedó vacía.</p></div>`;
  } else if (!items.length) {
    html += `<div class="vacio"><div class="emo">🛒</div><b>La lista está vacía</b>
      <p>Toca «Agregar productos» cuando algo falte en casa. Al comprarlo, márcalo con el círculo.</p></div>`;
  } else {
    html += `<p class="ayuda">Toca el círculo cuando lo compres.</p>`;
    const grupos = new Map();
    for (const x of items) {
      const c = catDeProducto(x.p);
      if (!grupos.has(c.id)) grupos.set(c.id, { c, xs: [] });
      grupos.get(c.id).xs.push(x);
    }
    const orden = [...grupos.values()].sort((a, b) => (a.c.orden || 0) - (b.c.orden || 0));
    for (const { c, xs } of orden) {
      xs.sort((a, b) => a.p.nombre.localeCompare(b.p.nombre));
      html += `<h2 class="sec">${esc(c.icono)} ${esc(c.nombre)}</h2><ul class="grupo">${xs.map(({ i, p }) => {
        const det = [];
        const cant = Number(i.cantidad);
        if (i.cantidad !== null && i.cantidad !== '' && cant > 0 && (cant !== 1 || p.unidad !== 'unid.')) det.push(esc(conUnidad(cant, p.unidad)));
        if (i.nota) det.push(esc(i.nota));
        if (i.agregado_por && i.agregado_por !== yo) det.push(`Lo pidió ${esc(i.agregado_por)}`);
        return `<li class="fila item">
          <button class="check" data-act="marcarComprado" data-id="${esc(i.id)}" aria-label="Marcar ${esc(p.nombre)} como comprado"><span class="check-c">${ico.check}</span></button>
          <button class="fila-main" data-act="abrirItem" data-id="${esc(i.id)}">
            <span class="fila-t">${esc(p.nombre)}</span>${det.length ? `<span class="fila-s">${det.join(' · ')}</span>` : ''}
          </button></li>`;
      }).join('')}</ul>`;
    }
  }
  if (compradoHoy.length) {
    // Para coordinar cuando varios compran el mismo día: qué ya se compró, quién y a cuánto.
    html += `<h2 class="sec">✅ Comprado hoy</h2><ul class="grupo">${compradoHoy.map((c) => {
      const det = [esc(conUnidad(c.cantidad, c.unidad))];
      if (horaTexto(c.registrado)) det.unshift(horaTexto(c.registrado));
      if (c.comprado_por) det.push(esc(c.comprado_por));
      if (c.tienda) det.push(esc(c.tienda));
      return `<li><button class="fila fila-btn hecho" data-act="editarCompraGastos" data-id="${esc(c.id)}">
        <span class="check-c lleno">${ico.check}</span><span class="fila-txt"><span class="fila-t">${esc(nombreDe(e, c))}</span>
        <span class="fila-s">${det.join(' · ')}</span></span>
        ${tienePrecio(c) ? `<span class="precio">${money(Number(c.precio))}</span>` : '<span class="sin-precio">Sin precio</span>'}</button></li>`;
    }).join('')}</ul>`;
  }
  html += '</div>';
  const n = items.length;
  return {
    titulo: 'Lista de compras',
    corto: 'Lista',
    sub: n ? `${n} ${n === 1 ? 'producto' : 'productos'} por comprar` : 'Nada pendiente',
    der: botonNav('abrirAgregar', 'Agregar productos'),
    html
  };
}

registrar({
  abrirAgregar() { hojaAgregar('lista'); },
  abrirItem(el) { hojaItem(el.dataset.id); },
  marcarComprado(el) {
    el.classList.add('on');
    vibrar();
    const item = uno('lista', el.dataset.id);
    if (!item) return;
    setTimeout(() => hojaComprado({ pid: item.producto_id, itemId: item.id }), 160);
  },
  agregarRecordado(el) {
    agregarALista(el.dataset.pid);
    vibrar();
    aviso(`${esc(uno('productos', el.dataset.pid).nombre)} agregado a la lista ✓`);
  },
  agregarTodosRecordados() {
    const toca = porComprar(getEstado(), hoyStr());
    toca.forEach(({ p }) => agregarALista(p.id));
    vibrar();
    aviso(`${toca.length} productos agregados a la lista ✓`);
  }
});

/* =================== PRODUCTOS =================== */
export function vistaProductos() {
  const activos = productosActivos();
  const html = `<div class="contenido">
    <label class="buscar">${ico.buscar}<input id="qProd" type="search" placeholder="Buscar producto" value="${esc(ui.q)}" autocomplete="off" aria-label="Buscar producto"></label>
    <div id="listaProd">${listaProductos()}</div>
    <button class="btn btn-gris mt2" data-act="nuevoProducto">${ico.mas} Producto nuevo</button>
    ${esAdmin() ? '<button class="btn btn-gris mt" data-act="abrirCategorias">Editar categorías</button>' : ''}
  </div>`;
  return {
    titulo: 'Productos',
    corto: 'Productos',
    sub: `${activos.length} productos en ${todos('categorias').length} categorías`,
    der: botonNav('nuevoProducto', 'Producto nuevo'),
    html
  };
}

export function listaProductos() {
  const e = getEstado();
  const hoy = hoyStr();
  const q = norm(ui.q);
  const idx = indicePorProducto(e);
  const enLista = new Set(todos('lista').map((i) => i.producto_id));
  const fila = (p) => {
    const s = statsProducto(e, p.id, hoy, idx.get(p.id) || []);
    const sub = s.ultima
      ? `${haceDias(s.diasDesde)}${s.ultimoP ? ' · ' + money(Number(s.ultimoP.precio)) : ''}`
      : 'Sin compras todavía';
    const en = enLista.has(p.id);
    return `<li class="fila prod">
      <button class="fila-main" data-act="verProducto" data-pid="${esc(p.id)}"><span class="fila-t">${esc(p.nombre)}</span><span class="fila-s">${sub}</span></button>
      <button class="mini${en ? ' on' : ''}" data-act="toggleListaProd" data-pid="${esc(p.id)}" aria-label="${en ? 'Quitar de' : 'Agregar a'} la lista: ${esc(p.nombre)}">${en ? ico.check : ico.mas}</button>
    </li>`;
  };
  const activos = productosActivos().filter((p) => !q || norm(p.nombre).includes(q));
  if (!activos.length) return `<div class="vacio"><div class="emo">🔎</div><b>No encontramos «${esc(ui.q)}»</b><p>Puedes crearlo como producto nuevo.</p></div>`;
  let html = '';
  const vistos = new Set();
  for (const c of categoriasOrdenadas()) {
    const ps = activos.filter((p) => p.categoria_id === c.id).sort((a, b) => a.nombre.localeCompare(b.nombre));
    ps.forEach((p) => vistos.add(p.id));
    if (ps.length) html += `<h2 class="sec">${esc(c.icono)} ${esc(c.nombre)}</h2><ul class="grupo">${ps.map(fila).join('')}</ul>`;
  }
  const resto = activos.filter((p) => !vistos.has(p.id));
  if (resto.length) html += `<h2 class="sec">📦 Otros</h2><ul class="grupo">${resto.map(fila).join('')}</ul>`;
  return html;
}

registrar({
  verProducto(el) { hojaProducto(el.dataset.pid); },
  nuevoProducto() { hojaFormProducto({ nombre: ui.tab === 'productos' ? ui.q.trim() : '' }); },
  abrirCategorias() { hojaCategorias(); },
  toggleListaProd(el) {
    const pid = el.dataset.pid;
    const item = itemDeProducto(pid);
    const p = uno('productos', pid);
    vibrar();
    if (item) {
      del('lista', item.id);
      aviso(`${esc(p.nombre)} quitado de la lista`);
    } else {
      agregarALista(pid);
      aviso(`${esc(p.nombre)} agregado a la lista ✓`);
    }
  }
});

/* =================== GASTOS =================== */
export function vistaGastos() {
  const e = getEstado();
  const hoy = hoyStr();
  const mesHoy = mesDe(hoy);
  if (!ui.mes || ui.mes > mesHoy) ui.mes = mesHoy;
  const ym = ui.mes;
  const r = resumenMes(e, ym, hoy);
  const tend = tendencia(e, ym, 6);
  const mesPrev = nombreMes(r.prevYm);
  const hayCompras = Object.keys(e.compras).length > 0;

  let html = `<div class="contenido">
    <div class="mes-nav">
      <button data-act="mesAnterior" aria-label="Mes anterior">${ico.izq}</button>
      <b>${tituloMes(ym)}</b>
      <button data-act="mesSiguiente" aria-label="Mes siguiente" ${ym >= mesHoy ? 'disabled' : ''}>${ico.der}</button>
    </div>`;

  // Cifra principal
  let delta = '';
  if (r.hayPrev) {
    const dif = Math.round((r.total - r.totalPrev) * 100) / 100;
    const ref = r.esActual ? `que ${mesPrev} a la misma fecha` : `que ${mesPrev}`;
    if (dif === 0) delta = `<span class="delta igual">= Igual ${ref}</span>`;
    else {
      const sube = dif > 0;
      delta = `<span class="delta ${sube ? 'sube' : 'baja'}">${sube ? '▲' : '▼'} ${money(Math.abs(dif))} ${sube ? 'más' : 'menos'} (${pct(dif / r.totalPrev)})</span>
        <span class="delta-ref">${ref}</span>`;
    }
  } else if (r.n) {
    delta = `<span class="delta-ref">No hay compras con precio en ${mesPrev} para comparar.</span>`;
  }
  html += `<section class="tarjeta heroe">
    <p class="heroe-etq">${r.esActual ? 'Llevas gastado este mes' : `Gastaste en ${nombreMes(ym)}`}</p>
    <p class="cifra">${money(r.total)}</p>
    <div class="delta-fila">${delta}</div>
    <p class="meta">${r.n} ${r.n === 1 ? 'compra' : 'compras'}${r.sinPrecio ? ` · <span class="aviso-sp">${r.sinPrecio} sin precio (no suman)</span>` : ''}</p>
  </section>`;

  if (!hayCompras) {
    html += `<div class="vacio"><div class="emo">📊</div><b>Aquí verás tus gastos</b>
      <p>Cuando marques productos como comprados (con su precio), verás cuánto gastas al mes, en qué categorías y si estás comprando más o menos.</p></div></div>`;
    return { titulo: 'Gastos', corto: 'Gastos', sub: 'Lo que se gasta en la casa', der: botonNav('registrarCompra', 'Registrar compra'), html };
  }

  html += graficoTendencia(tend, ym, mesHoy);

  if (r.porCategoria.length) {
    const max = Math.max(...r.porCategoria.map((c) => c.total), 0.01);
    html += `<h2 class="sec">Por categoría</h2><section class="tarjeta cats">${r.porCategoria.map((c) => {
      const d = Math.round((c.total - c.previo) * 100) / 100;
      const comp = r.hayPrev ? (d === 0 ? ` · igual que ${mesCorto(r.prevYm)}` : ` · <span class="${d > 0 ? 'txt-sube' : 'txt-baja'}">${d > 0 ? '▲' : '▼'} ${money(Math.abs(d))}</span> vs ${mesCorto(r.prevYm)}`) : '';
      return `<div class="cat-f"><div class="cat-top"><span>${esc(c.icono)} ${esc(c.nombre)}</span><b>${money(c.total)}</b></div>
        <div class="cat-pista"><div class="cat-barra" style="width:${c.total > 0 ? Math.max(1.5, (c.total / max) * 100) : 0}%"></div></div>
        <div class="cat-s">${r.total > 0 ? `${pct(c.total / r.total)} del total` : '—'}${comp}</div></div>`;
    }).join('')}</section>`;
  }

  if (r.mas.length || r.menos.length) {
    const filaDif = (x, sube) => `<li class="dif-f"><span class="dif-n">${esc(x.nombre)}</span>
      <span class="dif-v"><b class="${sube ? 'txt-sube' : 'txt-baja'}">${sube ? '▲ +' : '▼ −'}${money(Math.abs(x.dif))}</b>
      <small>${money(x.total)} vs ${money(x.previo)}</small></span></li>`;
    html += `<h2 class="sec">Comparado con ${mesPrev}${r.esActual ? ' (a la misma fecha)' : ''}</h2><section class="tarjeta">`;
    if (r.mas.length) html += `<h3 class="sub-t">Estás gastando más en</h3><ul class="dif">${r.mas.map((x) => filaDif(x, true)).join('')}</ul>`;
    if (r.menos.length) html += `<h3 class="sub-t">Estás gastando menos en</h3><ul class="dif">${r.menos.map((x) => filaDif(x, false)).join('')}</ul>`;
    html += '</section>';
  }

  if (r.precios.length) {
    html += `<h2 class="sec">Cambios de precio</h2><section class="tarjeta"><ul class="dif">${r.precios.map((x) => `<li class="dif-f">
      <span class="dif-n">${esc(x.nombre)}<small>por ${esc(x.unidad || 'unid.')}</small></span>
      <span class="dif-v"><b class="${x.cambio > 0 ? 'txt-sube' : 'txt-baja'}">${x.cambio > 0 ? '▲' : '▼'} ${pct(x.cambio)}</b>
      <small>${money(Math.round(x.antes * 100) / 100)} → ${money(Math.round(x.ahora * 100) / 100)}</small></span></li>`).join('')}</ul>
      <p class="pista sola">Precio por unidad frente a la compra anterior. Se muestran cambios de 5% o más.</p></section>`;
  }

  if (r.personas.length > 1) {
    html += `<h2 class="sec">Quién compró</h2><ul class="grupo">${r.personas.map((x) => `<li class="fila"><span class="fila-txt"><span class="fila-t">${esc(x.nombre)}</span>
      <span class="fila-s">${x.n} ${x.n === 1 ? 'compra' : 'compras'}</span></span><span class="precio">${money(x.total)}</span></li>`).join('')}</ul>`;
  }

  if (r.dias.length) {
    html += `<h2 class="sec">Compras de ${nombreMes(ym)}</h2>`;
    for (const d of r.dias) {
      html += `<h3 class="sec-dia"><span>${fechaLarga(d.fecha, hoy)}</span><span>${money(d.total)}</span></h3><ul class="grupo">${d.compras.map((c) => {
        const cat = categoriaDe(e, c);
        const det = [esc(conUnidad(c.cantidad, c.unidad))];
        if (c.registrado && c.registrado.startsWith(c.fecha)) det.unshift(horaTexto(c.registrado));
        if (c.tienda) det.push(esc(c.tienda));
        if (c.comprado_por) det.push(esc(c.comprado_por));
        return `<li><button class="fila fila-btn" data-act="editarCompraGastos" data-id="${esc(c.id)}">
          <span class="emo-fila">${esc(cat.icono)}</span><span class="fila-txt"><span class="fila-t">${esc(nombreDe(e, c))}</span>
          <span class="fila-s">${det.join(' · ')}</span></span>
          ${tienePrecio(c) ? `<span class="precio">${money(Number(c.precio))}</span>` : '<span class="sin-precio">Sin precio</span>'}</button></li>`;
      }).join('')}</ul>`;
    }
  } else {
    html += `<div class="vacio chico"><b>Sin compras en ${nombreMes(ym)}</b></div>`;
  }
  html += `<button class="btn btn-gris mt" data-act="registrarCompra">${ico.mas} Registrar una compra</button></div>`;
  return { titulo: 'Gastos', corto: 'Gastos', sub: 'Lo que se gasta en la casa', der: botonNav('registrarCompra', 'Registrar compra'), html };
}

function graficoTendencia(tend, ym, mesHoy) {
  const max = Math.max(...tend.map((t) => t.total));
  const { tope, paso } = escala(max);
  const ticks = [0, paso, tope];
  const fmtEje = (v) => 'S/ ' + new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(v);
  const anteriores = tend.filter((t) => t.ym < ym && t.total > 0);
  const prom = anteriores.length ? anteriores.reduce((s, t) => s + t.total, 0) / anteriores.length : null;
  const nota = prom !== null
    ? `Promedio de ${anteriores.length === 1 ? 'el mes anterior' : `los ${anteriores.length} meses anteriores con compras`}: <b>${money(Math.round(prom * 100) / 100)}</b>`
    : '';
  return `<h2 class="sec">Últimos 6 meses</h2>
  <section class="tarjeta tend-card">
    <div class="tend-marco">
    <div class="tend" role="group" aria-label="Gasto por mes, últimos 6 meses">
      ${ticks.map((t) => `<div class="tend-grid${t === 0 ? ' cero' : ''}" style="bottom:${(t / tope) * 100}%"><span>${fmtEje(t)}</span></div>`).join('')}
      ${tend.map((t) => `<button class="tend-col${t.ym === ym ? ' sel' : ''}" data-act="irMes" data-ym="${t.ym}" ${t.ym > mesHoy ? 'disabled' : ''}
        aria-label="${cap(nombreMes(t.ym))}: ${money(t.total)}" title="${cap(nombreMes(t.ym))}: ${money(t.total)}">
        <span class="tend-bar" style="height:${t.total > 0 ? Math.max(1.5, (t.total / tope) * 100) : 0}%"></span></button>`).join('')}
    </div>
    <div class="tend-x">${tend.map((t) => `<span class="${t.ym === ym ? 'sel' : ''}">${cap(mesCorto(t.ym))}</span>`).join('')}</div>
    </div>
    ${nota ? `<p class="pista sola">${nota}</p>` : ''}
    <button class="link-chico" data-act="verCifras" aria-expanded="${ui.verCifras}">${ui.verCifras ? 'Ocultar cifras' : 'Ver cifras'}</button>
    ${ui.verCifras ? `<table class="tabla"><tbody>${[...tend].reverse().map((t) => `<tr class="${t.ym === ym ? 'sel' : ''}"><td>${tituloMes(t.ym)}</td><td>${money(t.total)}</td></tr>`).join('')}</tbody></table>` : ''}
  </section>`;
}

registrar({
  mesAnterior() { ui.mes = moverMes(ui.mes, -1); render(); },
  mesSiguiente() {
    const mh = mesDe(hoyStr());
    if (ui.mes < mh) { ui.mes = moverMes(ui.mes, 1); render(); }
  },
  irMes(el) { ui.mes = el.dataset.ym; render(); },
  verCifras() { ui.verCifras = !ui.verCifras; render(); },
  registrarCompra() { hojaAgregar('compra'); },
  editarCompraGastos(el) { hojaComprado({ compraId: el.dataset.id }); }
});

/* =================== AJUSTES =================== */
const LETRAS = [['normal', 'Normal'], ['grande', 'Grande'], ['muygrande', 'Muy grande']];
const NOMBRE_LETRA = Object.fromEntries(LETRAS);
export { aplicarLetra };

export function vistaAjustes() {
  const yo = getYo();
  const u = usuarioActual();
  const admin = esAdmin();
  const s = syncInfo();
  const hace = s.ultima ? haceTiempo(s.ultima) : 'nunca';
  const estadoFam = `<ul class="grupo">
      <li class="fila"><span class="fila-txt"><span class="fila-t">${s.estado === 'clave' ? '⚠️ El enlace ya no es válido' : '✅ Conectado con la familia'}</span>
        <span class="fila-s">${s.estado === 'clave' ? 'Pide el enlace nuevo a quien administra la app.' : `Actualizado ${hace}`}${s.pendientes ? ` · ${s.pendientes} cambio(s) por enviar` : ''}</span></span></li>
    </ul>`;
  let familia = '';
  if (VISTA_PREVIA) {
    familia = `<section class="tarjeta"><p class="parrafo"><b>Esta es una vista previa.</b> Lo que hagas aquí se guarda solo en este
      navegador y no llega a la familia. La versión para todos se abre desde el enlace de GitHub y guarda en la hoja de Google.</p></section>`;
  } else if (s.conectado) {
    familia = estadoFam + (admin ? `<button class="btn btn-azul" data-act="abrirCompartir">${ico.compartir} Invitar a la familia</button>` : '')
      + `<button class="btn btn-gris mt" data-act="sincronizarAhora">${ico.sync} Actualizar ahora</button>`;
  } else if (admin) {
    familia = `<section class="tarjeta"><p class="parrafo"><b>Ahora todo se guarda solo en este celular.</b>
      Para que la familia vea y edite la misma lista, conecta la hoja de Google.</p></section>
      <button class="btn btn-azul" data-act="abrirConectar">Conectar con Google Sheets</button>`;
  } else {
    familia = `<section class="tarjeta"><p class="parrafo">Este celular no está conectado. Abre el enlace que te enviaron por WhatsApp.</p></section>`;
  }

  const html = `<div class="contenido">
    <h2 class="sec">Tú</h2>
    <section class="tarjeta">
      <div class="yo-fila">${avatar(miNombre() || '?', 'grande')}<div><b>${esc(miNombre() || 'Sin nombre')}</b>
        <span>${u ? (u.rol === 'admin' ? 'Administrador' : 'Usuario') : 'Solo en este celular'}</span></div></div>
      ${s.conectado || usuarios().length > 1 ? '<button class="btn btn-gris mt" data-act="cambiarUsuario">Cambiar de usuario</button>' : ''}
      <label class="etq">Tamaño de la letra en este celular</label>
      <div class="seg" id="segLetra">${LETRAS.map(([v, t], i) => `<button data-act="elegirLetra" data-v="${v}" class="${yo.letra === v ? 'on' : ''}" style="font-size:${0.85 + i * 0.12}rem">${t}</button>`).join('')}</div>
    </section>
    <h2 class="sec">Familia</h2>
    ${familia}
    ${admin ? `<h2 class="sec mt2">Administración</h2>
    <ul class="grupo">
      <li><button class="fila fila-btn" data-act="abrirUsuarios"><span class="fila-txt"><span class="fila-t">Usuarios</span>
        <span class="fila-s">${usuarios().map((x) => esc(x.nombre)).join(', ') || 'Sin usuarios'}</span></span><span class="chev">${ico.der}</span></button></li>
      <li><button class="fila fila-btn" data-act="abrirCategorias"><span class="fila-txt"><span class="fila-t">Categorías</span></span><span class="chev">${ico.der}</span></button></li>
      <li><button class="fila fila-btn" data-act="abrirIngresos"><span class="fila-txt"><span class="fila-t">Ingresos recientes</span>
        <span class="fila-s">Quién abrió la app y cuándo</span></span><span class="chev">${ico.der}</span></button></li>
      ${VISTA_PREVIA ? '' : `<li><button class="fila fila-btn" data-act="exportarCsv"><span class="fila-txt"><span class="fila-t">Descargar compras (Excel/CSV)</span></span><span class="chev">${ico.der}</span></button></li>`}
    </ul>` : ''}
    <h2 class="sec">Tenerla como app</h2>
    <section class="tarjeta">
      <p class="parrafo"><b>iPhone:</b> abre la página en Safari, toca el botón Compartir y luego «Agregar a inicio».
        La primera vez que la abras desde el ícono, pega el enlace de la familia.</p>
      <p class="parrafo"><b>Android:</b> en Chrome, toca los tres puntos y luego «Agregar a la pantalla principal» o «Instalar app».</p>
    </section>
    ${s.conectado && admin ? `<button class="btn btn-gris rojo mt" data-act="desconectarCel">Desconectar este celular</button>` : ''}
    <p class="version">Mercadito del Hogar · versión 1.2</p>
  </div>`;
  return { titulo: 'Ajustes', corto: 'Ajustes', sub: '', der: '', html };
}

/* ---- Usuarios (solo administrador) ---- */
function hojaUsuarios() {
  const yoId = getYo().usuarioId;
  const html = `${cabHoja('Usuarios', { izq: 'Cerrar', der: 'Nuevo', accionDer: 'nuevoUsuario' })}
  <div class="hoja-cuerpo">
    <ul class="grupo">${usuarios().map((x) => `<li><button class="fila fila-btn" data-act="editarUsuario" data-id="${esc(x.id)}">
      ${avatar(x.nombre)}<span class="fila-txt"><span class="fila-t">${esc(x.nombre)}${x.id === yoId ? ' (tú)' : ''}</span>
      <span class="fila-s">${x.rol === 'admin' ? 'Administrador' : 'Usuario'} · letra ${NOMBRE_LETRA[x.letra] ? NOMBRE_LETRA[x.letra].toLowerCase() : 'grande'}</span></span>
      <span class="chev">${ico.der}</span></button></li>`).join('')}</ul>
    <p class="pista sola">Cada persona elige su nombre al abrir la app. La letra es la que verá al entrar; luego puede cambiarla en su celular.
    El administrador conecta la hoja, invita a la familia y edita usuarios y categorías.</p>
  </div>`;
  abrirHoja(html, { alta: true, cerrar: render });
}

function hojaFormUsuario(id = null) {
  const x = id ? uno('usuarios', id) : null;
  const html = `${cabHoja(x ? 'Editar usuario' : 'Nuevo usuario', { der: 'Guardar', accionDer: 'guardarUsuario' })}
  <div class="hoja-cuerpo" data-id="${esc(id || '')}">
    <label class="etq" for="fUsuNombre">Nombre</label>
    <input class="campo" id="fUsuNombre" maxlength="30" value="${esc(x ? x.nombre : '')}" autocomplete="off">
    <p class="error" id="errUsu" hidden></p>
    <label class="etq">Tipo de usuario</label>
    <div class="seg" id="segRol"><button data-act="elegirChip" data-v="usuario">Usuario</button><button data-act="elegirChip" data-v="admin">Administrador</button></div>
    <label class="etq">Tamaño de letra al entrar</label>
    <div class="seg" id="segUsuLetra">${LETRAS.map(([v, t]) => `<button data-act="elegirChip" data-v="${v}">${t}</button>`).join('')}</div>
    <button class="btn btn-azul mt2" data-act="guardarUsuario">Guardar</button>
    ${x && x.id !== getYo().usuarioId ? '<button class="btn btn-gris rojo mt" data-act="borrarUsuario">Eliminar usuario</button>' : ''}
  </div>`;
  abrirHoja(html, {
    alta: true,
    cerrar: render,
    montar: (h) => {
      const marcar = (sel, v) => h.querySelectorAll(`${sel} [data-v]`).forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      marcar('#segRol', x ? x.rol : 'usuario');
      marcar('#segUsuLetra', x ? x.letra || 'grande' : 'grande');
    }
  });
}

function hojaIngresos() {
  const lista = todos('ingresos').sort((a, b) => String(b.registrado || '').localeCompare(String(a.registrado || ''))).slice(0, 40);
  const html = `${cabHoja('Ingresos recientes', { izq: 'Cerrar' })}
  <div class="hoja-cuerpo">
    ${lista.length ? `<ul class="grupo">${lista.map((x) => `<li class="fila">${avatar(x.nombre)}<span class="fila-txt">
      <span class="fila-t">${esc(x.nombre)}</span><span class="fila-s">${esc(fechaHoraTexto(x.registrado))} · ${esc(x.dispositivo || '')}</span></span></li>`).join('')}</ul>`
    : '<div class="vacio chico"><b>Aún no hay ingresos</b></div>'}
    <p class="pista sola">Se registra cada vez que alguien toca su nombre al abrir la app. El historial completo está en la pestaña «Ingresos» de la hoja de Google.</p>
  </div>`;
  abrirHoja(html, { alta: true });
}

registrar({
  abrirIngresos() { hojaIngresos(); },
  abrirUsuarios() { hojaUsuarios(); },
  nuevoUsuario() { hojaFormUsuario(); },
  editarUsuario(el) { hojaFormUsuario(el.dataset.id); },
  guardarUsuario() {
    const cuerpo = document.querySelector('#hojas .hoja-cuerpo');
    const id = cuerpo.dataset.id;
    const nombre = cuerpo.querySelector('#fUsuNombre').value.trim().replace(/\s+/g, ' ');
    const err = cuerpo.querySelector('#errUsu');
    if (!nombre) { err.textContent = 'Escribe el nombre.'; err.hidden = false; return; }
    if (usuarios().some((x) => x.id !== id && norm(x.nombre) === norm(nombre))) { err.textContent = 'Ya hay un usuario con ese nombre.'; err.hidden = false; return; }
    const rol = (cuerpo.querySelector('#segRol .on') || {}).dataset?.v || 'usuario';
    const letra = (cuerpo.querySelector('#segUsuLetra .on') || {}).dataset?.v || 'grande';
    const previo = id ? uno('usuarios', id) : null;
    if (previo && previo.rol === 'admin' && rol !== 'admin' && usuarios().filter((x) => x.rol === 'admin').length === 1) {
      err.textContent = 'Debe quedar al menos un administrador.'; err.hidden = false; return;
    }
    const orden = previo ? previo.orden : Math.max(0, ...usuarios().map((x) => x.orden || 0)) + 1;
    put('usuarios', { ...(previo || {}), id: id || uid('u'), nombre, rol, letra, orden });
    hojaUsuarios();
  },
  borrarUsuario() {
    const id = document.querySelector('#hojas .hoja-cuerpo').dataset.id;
    const x = uno('usuarios', id);
    if (!x) return;
    if (x.rol === 'admin' && usuarios().filter((u) => u.rol === 'admin').length === 1) { aviso('Debe quedar al menos un administrador'); return; }
    del('usuarios', id);
    hojaUsuarios();
    aviso(`${esc(x.nombre)} eliminado`, { deshacer: () => put('usuarios', x) });
  },
  cambiarUsuario() { mostrarQuien({ cancelable: true }); }
});

function haceTiempo(ts) {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
}

registrar({
  elegirLetra(el) {
    guardarLetra(el.dataset.v);
    aplicarLetra(el.dataset.v);
    render();
  },
  sincronizarAhora() {
    sincronizar().then(() => aviso(syncInfo().estado === 'ok' ? 'Todo al día ✓' : 'Sin conexión. Se enviará al volver el internet.'));
  },
  desconectarCel() {
    const s = syncInfo();
    const extra = s.pendientes ? `\n\nOjo: hay ${s.pendientes} cambio(s) que aún no se enviaron y se perderán.` : '';
    if (!confirm('¿Desconectar este celular de la lista familiar? Los datos seguirán en la hoja de Google.' + extra)) return;
    desconectar();
    aviso('Celular desconectado');
  },
  exportarCsv() {
    const e = getEstado();
    const filas = Object.values(e.compras).sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (!filas.length) { aviso('Todavía no hay compras para descargar'); return; }
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const cab = ['fecha', 'producto', 'categoria', 'cantidad', 'unidad', 'precio', 'tienda', 'comprado_por', 'registrado'];
    const csv = [cab.join(';'), ...filas.map((c) => [c.fecha, nombreDe(e, c), categoriaDe(e, c).nombre, c.cantidad,
      c.unidad, tienePrecio(c) ? String(c.precio).replace('.', ',') : '', c.tienda, c.comprado_por, c.registrado || ''].map(q).join(';'))].join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mercadito-compras-${hoyStr()}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  },
  abrirCompartir() { hojaCompartir(); },
  abrirConectar() { hojaConectar(); }
});

/* ---- Invitar ---- */
function hojaCompartir() {
  const link = enlaceFamiliar();
  const texto = `Te invito a Mercadito, la lista de compras de nuestro hogar. Ábrela aquí: ${link}`;
  const html = `${cabHoja('Invitar a la familia', { izq: 'Cerrar' })}
  <div class="hoja-cuerpo">
    <p class="parrafo">Envía este enlace a tu familia. Quien lo abra verá y podrá editar la misma lista y los mismos gastos.</p>
    <a class="btn btn-verde" href="https://wa.me/?text=${encodeURIComponent(texto)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>
    ${navigator.share ? `<button class="btn btn-gris mt" data-act="compartirNativo">${ico.compartir} Compartir por otra app</button>` : ''}
    <button class="btn btn-gris mt" data-act="copiarEnlace">Copiar enlace</button>
    <p class="enlace" id="enlaceFam">${esc(link)}</p>
    <p class="pista sola">🔒 No lo publiques en redes: quien tenga el enlace puede ver y cambiar la lista.</p>
  </div>`;
  abrirHoja(html);
}

registrar({
  compartirNativo() {
    navigator.share({ title: 'Mercadito del Hogar', text: 'Te invito a Mercadito, la lista de compras de nuestro hogar.', url: enlaceFamiliar() }).catch(() => {});
  },
  copiarEnlace() {
    const link = enlaceFamiliar();
    (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
      .then(() => aviso('Enlace copiado ✓'))
      .catch(() => {
        const r = document.createRange();
        r.selectNodeContents(document.getElementById('enlaceFam'));
        getSelection().removeAllRanges();
        getSelection().addRange(r);
        aviso('Mantén presionado el enlace para copiarlo');
      });
  }
});

/* ---- Conectar con Google Sheets ---- */
function hojaConectar() {
  const html = `${cabHoja('Conectar con Google Sheets', { izq: 'Cerrar' })}
  <div class="hoja-cuerpo">
    <p class="parrafo">Se hace una sola vez, mejor desde la computadora. Los datos quedan en una hoja de tu Google Drive.</p>
    <ol class="pasos">
      <li>Crea una hoja nueva en <b>sheets.new</b> y ponle de nombre «Mercadito del Hogar».</li>
      <li>En la hoja: menú <b>Extensiones → Apps Script</b>. Borra lo que aparezca, pega el código y guarda.
        <button class="btn btn-gris mt" data-act="copiarCodigo">Copiar el código</button></li>
      <li><b>Implementar → Nueva implementación</b>. Tipo: <b>Aplicación web</b>. Ejecutar como: <b>Yo</b>.
        Quién tiene acceso: <b>Cualquier persona</b>. Toca Implementar y autoriza con tu cuenta.</li>
      <li>Copia la <b>URL de la aplicación web</b> (termina en /exec) y pégala aquí:</li>
    </ol>
    <input class="campo" id="fUrl" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" inputmode="url">
    <p class="error" id="errUrl" hidden></p>
    ${comprasLocales() ? `<label class="check-linea"><input type="checkbox" id="fSubir" checked> Subir las ${comprasLocales()} compras que ya registré en este celular</label>` : ''}
    <button class="btn btn-azul mt2" data-act="hacerConexion" id="btnConectar">Conectar</button>
  </div>`;
  abrirHoja(html, { alta: true });
}

registrar({
  copiarCodigo() {
    fetch('./apps-script/Code.gs').then((r) => r.text())
      .then((t) => navigator.clipboard.writeText(t))
      .then(() => aviso('Código copiado ✓ Pégalo en Apps Script'))
      .catch(() => aviso('No se pudo copiar. Ábrelo en la carpeta apps-script del repositorio.'));
  },
  async hacerConexion() {
    const url = document.querySelector('#hojas #fUrl').value.trim();
    const err = document.querySelector('#hojas #errUrl');
    const btn = document.querySelector('#hojas #btnConectar');
    const subir = document.querySelector('#hojas #fSubir');
    err.hidden = true;
    if (!urlValida(url)) {
      err.textContent = 'Esa no parece la URL correcta. Debe empezar con https://script.google.com/ y terminar en /exec';
      err.hidden = false;
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Conectando…';
    try {
      const r = await conectar(url, undefined, { subirCompras: subir ? subir.checked : true });
      cerrarHoja();
      aviso(r.vacio ? 'Conectado ✓ Tus datos ya están en la hoja de Google' : 'Conectado ✓ Ya ves los datos de la familia', { ms: 4500 });
      if (!usuarioActual()) mostrarQuien();
      else setTimeout(() => hojaCompartir(), 600);
    } catch (e) {
      btn.disabled = false;
      btn.textContent = 'Conectar';
      err.textContent = e.message === 'clave'
        ? 'Esa hoja ya está conectada con otra clave. Para unirte, pide el enlace familiar a quien la instaló.'
        : 'No se pudo conectar. Revisa la URL, que el acceso sea «Cualquier persona» y tu internet.';
      err.hidden = false;
    }
  }
});


