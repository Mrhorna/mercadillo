// Datos de EJEMPLO solo para capturas de pantalla y pruebas (no se usan en la app).
// Precios aproximados e inventados; no representan compras reales.
import { estadoInicial } from '../js/seed.js';

function rnd(seed) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

export function demo(hoy = '2026-11-27') {
  const e = estadoInicial();
  const r = rnd(7);
  const habitos = [
    // [producto, cada cuántos días, cantidad, precio unitario base]
    ['p-arroz', 12, 5, 4.3], ['p-aceite', 20, 1, 9.9], ['p-azucar', 25, 2, 4.2], ['p-fideos', 10, 3, 2.6],
    ['p-huevos', 7, 15, 0.56], ['p-leche', 6, 2, 5.4], ['p-pollo', 6, 1.5, 10.5], ['p-carne-de-res', 14, 1, 32],
    ['p-papa', 7, 3, 2.1], ['p-cebolla', 8, 2, 2.6], ['p-tomate', 7, 1.5, 3.4], ['p-limon', 9, 1, 4.5],
    ['p-pan', 3, 1, 5], ['p-agua-de-mesa', 10, 1, 15], ['p-detergente', 30, 1, 22.5], ['p-lejia', 21, 1, 4.2],
    ['p-papel-higienico', 28, 1, 24.9], ['p-balon-de-gas', 32, 1, 48], ['p-lavavajilla', 25, 1, 7.9], ['p-yogurt', 9, 1, 8.5]
  ];
  e.usuarios = {
    'u-luis': { id: 'u-luis', nombre: 'Luis', rol: 'admin', letra: 'grande', orden: 1, actualizado: 1 },
    'u-ana': { id: 'u-ana', nombre: 'Ana', rol: 'usuario', letra: 'grande', orden: 2, actualizado: 1 },
    'u-rosa': { id: 'u-rosa', nombre: 'Rosa', rol: 'usuario', letra: 'muygrande', orden: 3, actualizado: 1 }
  };
  const personas = ['Luis', 'Rosa', 'Rosa', 'Ana'];
  const tiendas = ['Mercado', 'Supermercado', 'Bodega', 'Mercado'];
  let id = 0;
  const inicio = Date.UTC(2026, 5, 1);
  const fin = Date.UTC(+hoy.slice(0, 4), +hoy.slice(5, 7) - 1, +hoy.slice(8, 10));
  for (const [pid, cada, cant, base] of habitos) {
    let t = inicio + Math.floor(r() * cada) * 86400000;
    let precio = base;
    while (t <= fin) {
      const fecha = new Date(t).toISOString().slice(0, 10);
      const mes = +fecha.slice(5, 7);
      // Inflación suave y algo de ruido; en octubre sube el aceite
      precio = base * (1 + (mes - 6) * 0.006) * (0.96 + r() * 0.08) * (pid === 'p-aceite' && mes >= 11 ? 1.12 : 1);
      const cantidad = pid === 'p-pollo' && mes === 11 ? 2.5 : cant;
      const p = e.productos[pid];
      const k = 'demo' + id++;
      e.compras[k] = {
        id: k, fecha, producto_id: pid, producto: p.nombre, categoria: e.categorias[p.categoria_id].nombre,
        cantidad, unidad: p.unidad, precio: r() < 0.04 ? null : Math.round(precio * cantidad * 10) / 10,
        tienda: tiendas[Math.floor(r() * tiendas.length)], comprado_por: personas[Math.floor(r() * personas.length)], actualizado: t,
        registrado: `${fecha} ${String(9 + Math.floor(r() * 11)).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}:00`
      };
      t += Math.round(cada * (0.8 + r() * 0.5)) * 86400000;
    }
  }
  // Lista actual
  const lista = [['p-arroz', 1, 'Rosa', ''], ['p-huevos', 15, 'Rosa', ''], ['p-leche', 2, 'Luis', ''],
    ['p-detergente', 1, 'Ana', 'El de bolsa grande'], ['p-pan', 1, 'Luis', ''], ['p-palta', 1, 'Rosa', '']];
  lista.forEach(([pid, cantidad, por, nota], i) => {
    e.lista['dl' + i] = { id: 'dl' + i, producto_id: pid, cantidad, nota, agregado_por: por, agregado_en: Date.now(), actualizado: 1 };
  });
  e.productos['p-pan'].frecuencia_dias = 3;
  for (const pid of ['p-aceite', 'p-balon-de-gas']) {
    const ult = Object.values(e.compras).filter((c) => c.producto_id === pid).map((c) => c.fecha).sort().pop();
    const dias = Math.round((fin - Date.parse(ult + 'T00:00:00Z')) / 86400000);
    e.productos[pid].frecuencia_dias = Math.max(1, dias - 2);
  }
  return e;
}


