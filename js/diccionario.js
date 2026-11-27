// Diccionario del hogar: artículos típicos de una casa en Perú, con sinónimos y marcas.
// Sirve para categorizar solo lo que se escribe y para sugerir productos al buscar.
// Formato: [nombre, unidad, 'sinónimos y marcas, separados por coma'].

export const CATEGORIAS_BASE = {
  abarrotes: ['Abarrotes', '🍚', 1],
  lacteos: ['Lácteos y huevos', '🥚', 2],
  carnes: ['Carnes y pescado', '🍗', 3],
  verduras: ['Frutas y verduras', '🥬', 4],
  panaderia: ['Panadería', '🍞', 5],
  bebidas: ['Bebidas', '🧃', 6],
  snacks: ['Snacks y dulces', '🍫', 7],
  limpieza: ['Limpieza', '🧽', 8],
  aseo: ['Aseo personal', '🧴', 9],
  hogar: ['Casa y cocina', '🏠', 10],
  bebe: ['Bebé', '👶', 11],
  mascotas: ['Mascotas', '🐶', 12],
  botiquin: ['Botiquín', '💊', 13],
  otros: ['Otros', '📦', 99]
};

const D = {
  abarrotes: [
    ['Arroz', 'kg', 'arroz costeño, arroz faraon, arroz paisana, arroz extra, arroz superior, arroz blanco, arroz añejo'],
    ['Arroz integral', 'kg', ''],
    ['Azúcar', 'kg', 'azucar rubia, azucar blanca, azucar cartavio'],
    ['Aceite', 'litro', 'aceite vegetal, aceite primor, aceite cocinero, aceite ideal, aceite capri, aceite de girasol'],
    ['Aceite de oliva', 'botella', 'oliva'],
    ['Fideos', 'paquete', 'fideo, tallarin, tallarines, spaghetti, espagueti, canuto, codito, corbata, cabello de angel, macarrones, pasta, don vittorio, lavaggi, molitalia'],
    ['Sal', 'bolsa', 'sal de cocina, sal emsal, sal marina'],
    ['Harina', 'kg', 'harina blanca flor, harina sin preparar, harina preparada, harina nicolini'],
    ['Avena', 'bolsa', 'avena 3 ositos, avena quaker, avena en hojuelas'],
    ['Lentejas', 'kg', 'lenteja'],
    ['Frejoles', 'kg', 'frejol, frijol, frijoles, frejol canario, frejol panamito, frejol negro'],
    ['Garbanzos', 'kg', 'garbanzo'],
    ['Arveja partida', 'kg', 'arvejas secas, arveja seca'],
    ['Pallares', 'kg', 'pallar'],
    ['Quinua', 'kg', 'quinoa'],
    ['Maíz para canchita', 'bolsa', 'maiz pop, maiz popcorn, maiz para cancha'],
    ['Maíz mote', 'kg', 'mote'],
    ['Trigo', 'kg', 'trigo pelado'],
    ['Sémola', 'bolsa', 'semola'],
    ['Morón', 'bolsa', 'moron'],
    ['Chuño', 'bolsa', 'chuno'],
    ['Maicena', 'caja', 'fecula de maiz, maizena'],
    ['Atún', 'lata', 'atun, filete de atun, atun florida, atun campomar, trozos de atun, conserva de atun'],
    ['Sardinas', 'lata', 'sardina, filete de caballa, caballa en lata, grated'],
    ['Leche evaporada', 'lata', 'leche gloria, leche en tarro, leche ideal, leche pura vida, tarro de leche'],
    ['Leche condensada', 'lata', 'condensada'],
    ['Café', 'frasco', 'cafe, nescafe, cafe altomayo, cafe kirma, cafe molido, cafe instantaneo, cafe en grano'],
    ['Cocoa', 'bolsa', 'chocolate en polvo, milo, cola cao, toddy'],
    ['Chocolate de taza', 'unid.', 'chocolate para taza'],
    ['Mermelada', 'frasco', 'mermelada de fresa, fanny, gloria mermelada'],
    ['Miel', 'frasco', 'miel de abeja, miel de maple'],
    ['Mantequilla de maní', 'frasco', 'mantequilla de mani'],
    ['Cereal', 'caja', 'cereales, corn flakes, angel, zucaritas, granola, chocapic'],
    ['Sillao', 'botella', 'salsa de soya, soya'],
    ['Vinagre', 'botella', 'vinagre blanco, vinagre tinto'],
    ['Mayonesa', 'unid.', 'mayonesa alacena, mayo'],
    ['Kétchup', 'unid.', 'ketchup, catchup'],
    ['Mostaza', 'unid.', ''],
    ['Salsa de tomate', 'unid.', 'pomarola, pasta de tomate, salsa roja'],
    ['Ají panca', 'unid.', 'aji panca, aji panca en pasta'],
    ['Ají amarillo en pasta', 'unid.', 'aji amarillo en pasta, pasta de aji amarillo, aji molido'],
    ['Ajinomoto', 'bolsa', 'glutamato, aji no moto'],
    ['Sazonador', 'unid.', 'sibarita, sazonador sibarita, tuco, aderezo'],
    ['Caldo en cubitos', 'caja', 'cubitos, maggi, caldo de gallina, cubito'],
    ['Comino', 'bolsa', ''],
    ['Pimienta', 'bolsa', 'pimienta negra'],
    ['Orégano seco', 'bolsa', 'oregano seco'],
    ['Palillo', 'bolsa', 'curcuma, cúrcuma'],
    ['Canela entera', 'unid.', 'canela en rama, canela'],
    ['Clavo de olor', 'unid.', 'clavo'],
    ['Laurel', 'bolsa', 'hojas de laurel'],
    ['Pasas', 'unid.', 'pasa, pasitas'],
    ['Gelatina', 'caja', 'gelatina universal, jello'],
    ['Mazamorra morada', 'caja', 'mazamorra'],
    ['Flan', 'caja', 'pudin, pudín'],
    ['Polvo de hornear', 'unid.', 'royal'],
    ['Esencia de vainilla', 'botella', 'vainilla'],
    ['Aceitunas', 'bolsa', 'aceituna, aceitunas de botija'],
    ['Duraznos en almíbar', 'lata', 'duraznos en almibar, durazno en lata'],
    ['Champiñones en lata', 'lata', 'champinones en lata'],
    ['Choclo en lata', 'lata', 'maiz dulce, choclo desgranado'],
    ['Arroz con leche', 'caja', '']
  ],
  lacteos: [
    ['Huevos', 'unid.', 'huevo, huevos rosados, huevos de corral, maple de huevos, docena de huevos'],
    ['Leche', 'litro', 'leche fresca, leche uht, leche en caja, leche entera, leche deslactosada, leche laive, leche light, leche descremada, leche de vaca'],
    ['Leche en polvo', 'bolsa', ''],
    ['Leche de almendras', 'litro', 'leche vegetal, leche de soya, leche de avena'],
    ['Yogurt', 'botella', 'yogur, yogurt gloria, yogurt laive, yogurt griego, yogurt bebible'],
    ['Queso fresco', 'unid.', 'queso, queso de vaca, quesillo'],
    ['Queso edam', 'unid.', 'queso andino, queso mantecoso, queso suizo, queso tajado, queso en tajadas'],
    ['Queso parmesano', 'unid.', 'parmesano, queso rallado'],
    ['Queso mozzarella', 'unid.', 'mozzarella'],
    ['Queso crema', 'unid.', 'philadelphia'],
    ['Mantequilla', 'unid.', 'mantequilla gloria, mantequilla laive'],
    ['Margarina', 'unid.', 'manty, dorina'],
    ['Crema de leche', 'unid.', 'nata'],
    ['Manjar blanco', 'unid.', 'manjar, dulce de leche'],
    ['Requesón', 'unid.', 'requeson']
  ],
  carnes: [
    ['Pollo entero', 'unid.', 'pollo, pollos, pollo entero'],
    ['Pechuga de pollo', 'kg', 'pechuga, filete de pollo'],
    ['Pierna de pollo', 'kg', 'pierna, piernas de pollo, encuentro'],
    ['Alitas de pollo', 'kg', 'alitas, alas de pollo'],
    ['Menudencia', 'kg', 'higado de pollo, mollejas, menudencia de pollo'],
    ['Carne de res', 'kg', 'carne, carne de vaca, res, lomo fino, asado de tira, osobuco, sancochado, cadera, tapa, guiso'],
    ['Carne molida', 'kg', 'molida, carne picada'],
    ['Bistec', 'filete', 'bisteck, bisteak, bistek, bife'],
    ['Chuleta', 'filete', 'chuletas, chuleta de cerdo'],
    ['Cerdo', 'kg', 'chancho, carne de cerdo, panceta, costilla de cerdo, lomo de cerdo, chicharron'],
    ['Pescado', 'kg', 'bonito, jurel, perico, merluza, corvina, lenguado, caballa, cojinova, pejerrey, filete de pescado'],
    ['Tilapia', 'paquete', ''],
    ['Trucha', 'kg', ''],
    ['Mariscos', 'kg', 'langostinos, camarones, calamar, conchas, choros, pulpo, mixtura de mariscos'],
    ['Pavo', 'kg', 'pechuga de pavo'],
    ['Hot dog', 'paquete', 'hotdog, salchichas, salchicha, frankfurter'],
    ['Jamonada', 'paquete', 'jamon, jamón, jamon ingles, jamon del pais, jamon de pavo'],
    ['Chorizo', 'paquete', 'chorizos'],
    ['Tocino', 'paquete', 'bacon, tocineta'],
    ['Embutidos', 'paquete', 'mortadela, salame'],
    ['Hamburguesas', 'paquete', 'hamburguesa'],
    ['Nuggets', 'paquete', 'nuggets de pollo, apanados'],
    ['Cordero', 'kg', 'carnero']
  ],
  verduras: [
    ['Papa', 'kg', 'papas, papa blanca, papa yungay, papa canchan'],
    ['Papa única', 'kg', 'papa unica'],
    ['Papa huayro', 'kg', 'papa wayro'],
    ['Papa amarilla', 'kg', ''],
    ['Camote', 'kg', 'camotes'],
    ['Yuca', 'kg', 'yucas'],
    ['Olluco', 'kg', 'ollucos'],
    ['Cebolla', 'kg', 'cebolla roja, cebollas'],
    ['Cebolla china', 'atado', 'cebollita china'],
    ['Ajos', 'bolsa', 'ajo, cabeza de ajo'],
    ['Tomate', 'kg', 'tomates'],
    ['Zanahoria', 'kg', 'zanahorias'],
    ['Lechuga', 'unid.', 'lechuga americana, lechuga crespa, lechuga romana'],
    ['Repollo', 'unid.', 'col'],
    ['Brócoli', 'unid.', 'brocoli'],
    ['Coliflor', 'unid.', ''],
    ['Espinaca', 'atado', 'espinacas'],
    ['Acelga', 'atado', ''],
    ['Apio', 'atado', ''],
    ['Poro', 'atado', 'puerro'],
    ['Perejil', 'atado', ''],
    ['Culantro', 'atado', 'cilantro'],
    ['Hierbabuena', 'atado', 'yerbabuena, menta'],
    ['Huacatay', 'atado', ''],
    ['Albahaca', 'atado', ''],
    ['Zapallo', 'kg', 'zapallo macre'],
    ['Zapallito italiano', 'kg', 'zapallito, calabacin'],
    ['Pepino', 'kg', 'pepinillo'],
    ['Pimiento', 'kg', 'pimiento rojo, pimenton'],
    ['Ají amarillo', 'unid.', 'aji, aji amarillo fresco'],
    ['Ají limo', 'unid.', 'aji limo'],
    ['Ají verde', 'unid.', 'ajies verdes, aji verde'],
    ['Rocoto', 'unid.', 'rocotos'],
    ['Choclo', 'unid.', 'choclos, maiz choclo'],
    ['Habas', 'kg', 'haba'],
    ['Vainitas', 'kg', 'vainita, judias verdes'],
    ['Arvejas', 'kg', 'arveja, arveja verde, alverjas'],
    ['Betarraga', 'atado', 'beterraga, vetarraga, remolacha'],
    ['Rabanito', 'atado', 'rabanitos, rabano'],
    ['Nabo', 'unid.', ''],
    ['Champiñones', 'paquete', 'champinones, hongos'],
    ['Kion', 'unid.', 'jengibre'],
    ['Palta', 'kg', 'paltas, palta fuerte, palta hass, aguacate'],
    ['Limón', 'kg', 'limon, limones'],
    ['Naranja', 'kg', 'naranjas, naranja de jugo'],
    ['Mandarina', 'kg', 'mandarinas, manderina'],
    ['Plátano', 'kg', 'platano, platanos, platano de seda, platano isla, guineo'],
    ['Plátano de freír', 'unid.', 'platano bellaco, platano verde, platano de freir'],
    ['Manzana', 'kg', 'manzanas, manzana roja, manzana verde, manzana israel, manzana delicia'],
    ['Pera', 'kg', 'peras'],
    ['Uva', 'kg', 'uvas'],
    ['Fresa', 'kg', 'fresas, frutilla'],
    ['Papaya', 'unid.', ''],
    ['Piña', 'unid.', 'pina'],
    ['Sandía', 'unid.', 'sandia'],
    ['Melón', 'unid.', 'melon'],
    ['Mango', 'kg', 'mangos'],
    ['Granadilla', 'unid.', 'granadillas'],
    ['Maracuyá', 'kg', 'maracuya'],
    ['Chirimoya', 'unid.', ''],
    ['Lúcuma', 'unid.', 'lucuma'],
    ['Tuna', 'kg', 'tunas'],
    ['Durazno', 'kg', 'duraznos, melocoton'],
    ['Kiwi', 'unid.', ''],
    ['Arándanos', 'paquete', 'arandanos'],
    ['Aguaymanto', 'paquete', ''],
    ['Coco', 'unid.', ''],
    ['Ciruela', 'kg', 'ciruelas'],
    ['Membrillo', 'kg', '']
  ],
  panaderia: [
    ['Pan', 'bolsa', 'pan frances, pan de yema, pan ciabatta, pan chapla, pan integral, tolete, baguette, pan del dia, panes'],
    ['Pan de molde', 'paquete', 'pan bimbo, bimbo, pan de molde integral, pan tajado'],
    ['Tostadas', 'paquete', 'pan tostado'],
    ['Panetón', 'unid.', 'paneton, panetón donofrio'],
    ['Pan árabe', 'paquete', 'pan arabe, tortillas, pan pita'],
    ['Queque', 'unid.', 'keke, bizcocho, torta'],
    ['Empanadas', 'unid.', 'empanada']
  ],
  bebidas: [
    ['Agua de mesa', 'bidón', 'agua, bidon de agua, agua cielo, agua san luis, agua san mateo, agua sin gas'],
    ['Agua mineral', 'botella', 'agua con gas'],
    ['Gaseosa', 'botella', 'gaseosas, inca kola, coca cola, cocacola, sprite, fanta, pepsi, guarana, seven up, 7up, kola real'],
    ['Jugo', 'caja', 'jugos, frugos, pulp, nectar, jugo de naranja'],
    ['Refresco en polvo', 'unid.', 'zuko, refresco instantaneo'],
    ['Chicha morada', 'botella', 'chicha'],
    ['Infusiones', 'caja', 'te, té, manzanilla, anis, hierba luisa, mate de coca, filtrantes, emoliente, cedron'],
    ['Cerveza', 'paquete', 'cervezas, pilsen, cristal, cusqueña, cusquena, corona, six pack'],
    ['Vino', 'botella', 'vino tinto, vino blanco, tacama, intipalka'],
    ['Pisco', 'botella', ''],
    ['Rehidratante', 'botella', 'sporade, gatorade, electrolitos'],
    ['Energizante', 'botella', 'volt, red bull']
  ],
  snacks: [
    ['Galletas', 'paquete', 'galleta, galletas soda, soda field, casino, oreo, chomps, morochas, ritz, vainilla field, glacitas, tentacion'],
    ['Chocolate', 'unid.', 'chocolates, sublime, triangulo, princesa, cua cua, doña pepa, chocolate de leche'],
    ['Caramelos', 'bolsa', 'caramelo, dulces, golosinas'],
    ['Chicles', 'paquete', 'chicle, trident'],
    ['Papitas', 'bolsa', 'papas fritas de bolsa, papas lays, papitas lays, lays, inka chips, piqueo snax, doritos, cheese tris, chizitos'],
    ['Chifles', 'bolsa', 'chifle'],
    ['Maní', 'bolsa', 'mani, mani salado, mani confitado'],
    ['Canchita', 'bolsa', 'pop corn, popcorn, cancha'],
    ['Gomitas', 'bolsa', 'gomas, ositos de goma'],
    ['Helado', 'unid.', 'helados, donofrio, d onofrio'],
    ['Alfajores', 'paquete', 'alfajor'],
    ['Turrón', 'unid.', 'turron'],
    ['Barras de cereal', 'caja', 'barra de cereal']
  ],
  limpieza: [
    ['Detergente', 'bolsa', 'detergente en polvo, ace, ariel, bolivar, opal, sapolio detergente, marsella, ña pancha'],
    ['Detergente líquido', 'botella', 'detergente liquido'],
    ['Jabón de ropa', 'unid.', 'jabon de ropa, jabon para ropa, jabon bolivar, jabon de lavar, jabon marsella, jabon en barra'],
    ['Lejía', 'botella', 'lejia, cloro, clorox, clorandina, sapolio lejia'],
    ['Lavavajilla', 'unid.', 'lavavajillas, ayudin, lavaplatos, sapolio lavavajilla, lava vajilla'],
    ['Esponjas', 'paquete', 'esponja, virulana, scotch brite, esponja verde'],
    ['Bolsas de basura', 'paquete', 'bolsa de basura, bolsas para basura'],
    ['Desinfectante', 'botella', 'poett, pinesol, pine sol, limpiatodo, limpia todo, sapolio limpiatodo, lysol'],
    ['Suavizante', 'botella', 'downy, suavitel, bolivar suavizante'],
    ['Papel toalla', 'paquete', 'toalla de papel, papel de cocina'],
    ['Quitagrasa', 'unid.', 'quita grasa, desengrasante'],
    ['Limpiavidrios', 'unid.', 'limpia vidrios'],
    ['Cera para pisos', 'unid.', 'cera, cera de pisos'],
    ['Ambientador', 'unid.', 'glade, aromatizador'],
    ['Insecticida', 'unid.', 'raid, mata cucarachas, baygon'],
    ['Limpiador de baño', 'unid.', 'harpic, pato purific, pastillas para inodoro'],
    ['Quitamanchas', 'unid.', 'vanish'],
    ['Escoba', 'unid.', 'escobas'],
    ['Recogedor', 'unid.', ''],
    ['Trapeador', 'unid.', 'mopa, trapeador'],
    ['Franela', 'unid.', 'trapo, paño, pano de limpieza, franelas'],
    ['Guantes de limpieza', 'unid.', 'guantes'],
    ['Lustramuebles', 'unid.', 'lustra muebles']
  ],
  aseo: [
    ['Papel higiénico', 'paquete', 'papel higienico, papel toilet, papel de baño, papel de bano, elite, suave, noble, paracas'],
    ['Jabón', 'unid.', 'jabon, jabon de tocador, protex, dove, lux, camay, neko, jabon de baño'],
    ['Jabón líquido', 'botella', 'jabon liquido, jabon de manos'],
    ['Champú', 'botella', 'champu, shampoo, head & shoulders, head and shoulders, pantene, sedal, h&s'],
    ['Acondicionador', 'botella', 'balsamo, bálsamo'],
    ['Pasta dental', 'unid.', 'crema dental, colgate, dento, kolynos, pasta de dientes'],
    ['Cepillo de dientes', 'unid.', 'cepillo dental, cepillos de dientes'],
    ['Hilo dental', 'unid.', ''],
    ['Enjuague bucal', 'botella', 'listerine'],
    ['Desodorante', 'unid.', 'rexona, axe, nivea desodorante, antitranspirante'],
    ['Toallas higiénicas', 'paquete', 'toallas higienicas, kotex, nosotras, always, toallas femeninas'],
    ['Protectores diarios', 'paquete', 'protector diario'],
    ['Afeitadora', 'unid.', 'prestobarba, gillette, maquina de afeitar, rastrillo'],
    ['Espuma de afeitar', 'unid.', ''],
    ['Crema corporal', 'unid.', 'crema humectante, crema para el cuerpo, crema de manos, crema para manos, nivea'],
    ['Bloqueador', 'unid.', 'protector solar, bloqueador solar'],
    ['Algodón', 'bolsa', 'algodon'],
    ['Hisopos', 'caja', 'cotonetes'],
    ['Gel para cabello', 'unid.', 'gel'],
    ['Colonia', 'unid.', 'perfume'],
    ['Talco', 'unid.', 'talco para pies']
  ],
  hogar: [
    ['Balón de gas', 'balón', 'gas, balon, balon de gas, glp'],
    ['Focos', 'unid.', 'foco, bombilla, foco led'],
    ['Pilas', 'paquete', 'pila, baterias, bateria'],
    ['Fósforos', 'caja', 'fosforos, cerillos'],
    ['Velas', 'paquete', 'vela'],
    ['Papel aluminio', 'unid.', 'aluminio'],
    ['Papel film', 'unid.', 'film plastico, plastico film, film'],
    ['Bolsas herméticas', 'paquete', 'bolsas hermeticas, ziploc'],
    ['Tápers', 'unid.', 'taper, tapers, tupper'],
    ['Encendedor', 'unid.', 'encendedores, chispero'],
    ['Cinta adhesiva', 'unid.', 'cinta, scotch, cinta de embalaje'],
    ['Pegamento', 'unid.', 'goma, terokal, silicona'],
    ['Carbón', 'bolsa', 'carbon'],
    ['Mondadientes', 'caja', 'palitos de dientes, palillos'],
    ['Platos descartables', 'paquete', 'platos desechables'],
    ['Vasos descartables', 'paquete', 'vasos desechables'],
    ['Cubiertos descartables', 'paquete', 'cubiertos desechables, tenedores descartables'],
    ['Servilletas', 'paquete', 'servilleta'],
    ['Filtros de café', 'paquete', 'filtros de cafe']
  ],
  bebe: [
    ['Pañales', 'paquete', 'panales, pañal, huggies, pampers, babysec, panal'],
    ['Toallitas húmedas', 'paquete', 'toallitas humedas, toallitas'],
    ['Leche de fórmula', 'lata', 'leche de formula, enfamil, nan, similac, formula infantil'],
    ['Papilla', 'frasco', 'papillas, compota'],
    ['Crema para escaldaduras', 'unid.', 'hipoglos, desitin'],
    ['Biberón', 'unid.', 'biberon, chupon, mamadera']
  ],
  mascotas: [
    ['Comida para perro', 'bolsa', 'comida de perro, dog chow, ricocan, mimaskot, croquetas, alimento para perro'],
    ['Comida para gato', 'bolsa', 'comida de gato, cat chow, whiskas, ricocat, michi'],
    ['Arena para gato', 'bolsa', 'arena sanitaria, arena de gato'],
    ['Premios para mascota', 'bolsa', 'snacks para perro, huesitos'],
    ['Antipulgas', 'unid.', 'pipeta, pipeta antipulgas, collar antipulgas']
  ],
  botiquin: [
    ['Paracetamol', 'caja', 'panadol, acetaminofen'],
    ['Ibuprofeno', 'caja', 'ibuprofen, advil'],
    ['Antigripal', 'caja', 'panadol antigripal, nastizol, pastillas para la gripe'],
    ['Alcohol', 'botella', 'alcohol medicinal'],
    ['Alcohol en gel', 'botella', 'gel antibacterial'],
    ['Agua oxigenada', 'botella', ''],
    ['Curitas', 'caja', 'curita, banditas'],
    ['Gasas', 'paquete', 'gasa, venda, esparadrapo'],
    ['Vitaminas', 'frasco', 'vitamina c, multivitaminico'],
    ['Sal de frutas', 'unid.', 'sal de andrews, eno'],
    ['Repelente', 'unid.', 'off, repelente de mosquitos'],
    ['Mascarillas', 'caja', 'mascarilla, tapabocas'],
    ['Termómetro', 'unid.', 'termometro']
  ]
};

/* ---------- Índice y búsqueda ---------- */
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9&\s]/g, ' ').replace(/\s+/g, ' ').trim();
const raices = (w) => {
  const r = new Set([w]);
  if (w.length > 3 && w.endsWith('s')) r.add(w.slice(0, -1));
  if (w.length > 4 && w.endsWith('es')) r.add(w.slice(0, -2));
  return r;
};
const coincide = (a, b) => { const ra = raices(a); for (const x of raices(b)) if (ra.has(x)) return true; return false; };

export const ENTRADAS = [];
for (const [cat, lista] of Object.entries(D)) {
  for (const [nombre, unidad, sin] of lista) {
    const frases = [nombre, ...sin.split(',')].map(norm).filter(Boolean);
    ENTRADAS.push({ nombre, categoria: cat, unidad, frases: [...new Set(frases)].map((f) => ({ f, t: f.split(' ') })) });
  }
}

function contiene(tokens, frase) {
  for (let i = 0; i + frase.length <= tokens.length; i++) {
    if (frase.every((p, j) => coincide(tokens[i + j], p))) return true;
  }
  return false;
}

/**
 * Categoriza un texto libre ("leche gloria", "jabón bolivar", "pañales huggies G").
 * Devuelve { categoria, unidad, entrada } con la frase más larga reconocida, o categoría "otros".
 */
export function clasificar(texto) {
  const tokens = norm(texto).split(' ').filter(Boolean);
  let mejor = null;
  let puntaje = 0;
  for (const e of ENTRADAS) {
    for (const { f, t } of e.frases) {
      const p = t.length * 100 + f.length;
      if (p > puntaje && contiene(tokens, t)) { mejor = e; puntaje = p; }
    }
  }
  return mejor
    ? { categoria: mejor.categoria, unidad: mejor.unidad, entrada: mejor }
    : { categoria: 'otros', unidad: 'unid.', entrada: null };
}

/** Sugerencias para lo que se va escribiendo (excluye nombres que ya existen en el catálogo). */
export function sugerir(texto, existentes = new Set(), max = 6) {
  const q = norm(texto);
  if (q.length < 2) return [];
  const conPuntaje = [];
  for (const e of ENTRADAS) {
    if (existentes.has(norm(e.nombre))) continue;
    let p = 0;
    for (const { f } of e.frases) {
      if (f === q) p = Math.max(p, 4);
      else if (f.startsWith(q)) p = Math.max(p, 3);
      else if (f.includes(' ' + q)) p = Math.max(p, 2);
    }
    if (norm(e.nombre).startsWith(q)) p += 1;
    if (p) conPuntaje.push([p, e]);
  }
  return conPuntaje.sort((a, b) => b[0] - a[0] || a[1].nombre.localeCompare(b[1].nombre)).slice(0, max).map(([, e]) => e);
}

export const normDic = norm;
