// Catálogo inicial: productos típicos de una casa en Perú. Se edita desde la app.

const CATEGORIAS = [
  ['abarrotes', 'Abarrotes', '🍚'],
  ['lacteos', 'Lácteos y huevos', '🥚'],
  ['carnes', 'Carnes y pescado', '🍗'],
  ['verduras', 'Frutas y verduras', '🥬'],
  ['panaderia', 'Panadería', '🍞'],
  ['bebidas', 'Bebidas', '🧃'],
  ['limpieza', 'Limpieza', '🧽'],
  ['aseo', 'Aseo personal', '🧴'],
  ['hogar', 'Casa y cocina', '🏠'],
  ['otros', 'Otros', '📦']
];

const PRODUCTOS = {
  abarrotes: [['Arroz', 'kg'], ['Azúcar', 'kg'], ['Aceite', 'botella'], ['Fideos', 'paquete'], ['Sal', 'bolsa'],
    ['Lentejas', 'kg'], ['Avena', 'bolsa'], ['Atún', 'lata'], ['Café', 'frasco'], ['Leche evaporada', 'lata']],
  lacteos: [['Huevos', 'unid.'], ['Leche', 'litro'], ['Yogurt', 'botella'], ['Queso fresco', 'unid.'],
    ['Mantequilla', 'unid.']],
  carnes: [['Pollo', 'kg'], ['Carne de res', 'kg'], ['Pescado', 'kg'], ['Cerdo', 'kg'], ['Embutidos', 'paquete']],
  verduras: [['Papa', 'kg'], ['Cebolla', 'kg'], ['Tomate', 'kg'], ['Ajos', 'bolsa'], ['Limón', 'kg'],
    ['Zanahoria', 'kg'], ['Plátano', 'kg'], ['Manzana', 'kg'], ['Palta', 'kg']],
  panaderia: [['Pan', 'bolsa'], ['Pan de molde', 'paquete']],
  bebidas: [['Agua de mesa', 'bidón'], ['Gaseosa', 'botella'], ['Infusiones', 'caja']],
  limpieza: [['Detergente', 'bolsa'], ['Lejía', 'botella'], ['Lavavajilla', 'unid.'], ['Esponjas', 'paquete'],
    ['Bolsas de basura', 'paquete'], ['Desinfectante', 'botella'], ['Suavizante', 'botella'], ['Papel toalla', 'paquete']],
  aseo: [['Papel higiénico', 'paquete'], ['Jabón', 'unid.'], ['Champú', 'botella'], ['Pasta dental', 'unid.'],
    ['Desodorante', 'unid.']],
  hogar: [['Balón de gas', 'balón'], ['Focos', 'unid.'], ['Pilas', 'paquete']],
  otros: []
};

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function estadoInicial() {
  const estado = { usuarios: {}, categorias: {}, productos: {}, lista: {}, compras: {}, ingresos: {} };
  CATEGORIAS.forEach(([id, nombre, icono], i) => {
    const cid = 'c-' + id;
    estado.categorias[cid] = { id: cid, nombre, icono, orden: i + 1, actualizado: 0 };
    PRODUCTOS[id].forEach(([n, unidad]) => {
      const pid = 'p-' + slug(n);
      estado.productos[pid] = { id: pid, nombre: n, categoria_id: cid, unidad, frecuencia_dias: null, archivado: 0, actualizado: 0 };
    });
  });
  return estado;
}

export const ICONOS_CATEGORIA = ['🍚', '🥚', '🍗', '🥬', '🍞', '🧃', '🧽', '🧴', '🏠', '📦', '🐶', '🐱',
  '👶', '💊', '🍼', '🧂', '🍫', '🍷', '🌿', '🎁', '✏️', '🔧'];
