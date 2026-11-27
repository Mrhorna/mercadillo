# Mercadito del Hogar

Las compras de nuestro hogar, en familia.

Se abre desde el celular como una app (estilo iPhone, letra grande) y lleva cuatro cosas:

- **Lista:** lo que falta en casa. Se marca con un círculo al comprarlo y se anota el precio.
- **Recordatorios:** "Ya toca comprar" según cada cuánto se compra cada producto (elegido o calculado solo).
- **Gastos:** total del mes, comparación con el mes anterior a la misma fecha, gasto por categoría,
  en qué se gasta más o menos, cambios de precio y quién compró.
- **Categorización automática:** un diccionario de casi 300 artículos del hogar en Perú, con sinónimos y marcas
  (Gloria, Sapolio, Inca Kola, Huggies…). Al escribir un producto nuevo, la app lo reconoce y lo guarda en su
  categoría; si no lo reconoce, va a "Otros" y se puede cambiar.

No necesita servidor propio: la página vive en GitHub Pages y los datos en una hoja de Google Sheets
de quien la instala. Sin internet sigue funcionando y envía los cambios al volver la conexión.

## Puesta en marcha (una sola vez)

### 1. Publicar la página
1. En este repositorio: **Settings → Pages**.
2. En *Build and deployment*, Source: **Deploy from a branch**; Branch: **main** y carpeta **/ (root)**. Guardar.
3. En uno o dos minutos la app queda en `https://<tu-usuario>.github.io/<nombre-del-repo>/`
   (con el repositorio `mercadillo`: `https://<tu-usuario>.github.io/mercadillo/`).

### 2. Conectar con Google Sheets (mejor desde la computadora)
1. Crea una hoja nueva en [sheets.new](https://sheets.new) y llámala "Mercadito del Hogar".
   Si la hoja ya viene preparada con usuarios, categorías y lista (ver `tests/hoja-inicial.mjs`), usa esa.
2. En la hoja: **Extensiones → Apps Script**. Borra lo que aparezca, pega el contenido de
   [`apps-script/Code.gs`](apps-script/Code.gs) y guarda.
3. **Implementar → Nueva implementación**. En el engranaje elige **Aplicación web**.
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier persona**.
4. Toca **Implementar** y autoriza con tu cuenta. Google mostrará "Google no verificó esta app": es tu
   propio script. Entra a *Configuración avanzada → Ir a … (no seguro) → Permitir*.
5. Copia la **URL de la aplicación web** (termina en `/exec`).
6. Abre la app en tu celular, pega la URL en la pantalla de inicio y toca **Conectar**.
   Si la hoja ya tiene usuarios, eliges tu nombre; si está vacía, te creas como administrador.

### 3. Invitar a la familia
En **Ajustes → Invitar a la familia** se genera un enlace para enviar por WhatsApp. Quien lo abre toca su
nombre ("¿Quién eres?") y ya ve la misma lista. Para tenerla como app:

- **iPhone:** en Safari, botón Compartir → "Agregar a inicio". La primera vez que se abre desde el ícono,
  se pega el enlace de la familia (el iPhone guarda aparte los datos de la app instalada).
- **Android:** en Chrome, tres puntos → "Agregar a la pantalla principal" o "Instalar app".

## Usuarios y permisos
- Cada vez que se abre la app (y al volver después de 30 minutos sin usarla) aparece "¿Quién eres?".
  Cada ingreso queda registrado en la pestaña `Ingresos` (nombre, fecha y hora, equipo) y el administrador
  ve los recientes en Ajustes. Los usuarios viven en la pestaña `Usuarios` de la hoja, no en este código.
- **Administrador:** conecta la hoja, invita a la familia, edita usuarios y categorías, elimina productos y
  descarga las compras.
- **Usuario:** usa la lista, agrega productos, registra compras y ve los gastos.
- Cada usuario tiene un tamaño de letra al entrar (normal, grande o muy grande); en su celular puede cambiarlo.
- Los permisos ordenan la app, no son una seguridad fuerte: todos entran con el mismo enlace familiar.

## Privacidad
- El código de este repositorio no tiene datos personales. Los datos viven solo en tu hoja de Google.
- El enlace familiar lleva la clave de acceso a la hoja: no lo publiques. Quien lo tenga puede ver y editar.
- Si el enlace se filtró: en Apps Script ejecuta la función `reiniciarClave`, vuelve a conectar desde tu app
  y comparte el enlace nuevo.

## Recordatorio semanal por correo (opcional)
1. En `Code.gs` completa `CORREOS_RECORDATORIO` (correos separados por coma) y `URL_APP`. Guarda.
2. En el editor elige la función `activarRecordatorioSemanal` y toca **Ejecutar** (pide permiso para enviar correos).
3. Cada sábado a las 8 a. m. llega un correo con lo que toca comprar y lo que está en la lista.

## Actualizar el script sin cambiar la URL
Tras editar `Code.gs`: **Implementar → Administrar implementaciones → editar (lápiz) → Versión: Nueva versión →
Implementar**. Si creas una implementación nueva, la URL cambia y hay que volver a conectar.

## Cómo funciona
| Parte | Archivo |
|---|---|
| Página y diseño | `index.html`, `css/app.css` |
| Pantallas | `js/vistas.js` (pestañas), `js/hojas.js` (ventanas de compra, producto, etc.) |
| Datos y sincronización | `js/store.js`: guarda en el celular, cola de cambios y sincronización con la hoja |
| Analítica | `js/analytics.js` (funciones puras, con pruebas) |
| Catálogo inicial | `js/seed.js` |
| Diccionario del hogar (categorización) | `js/diccionario.js` |
| Servidor | `apps-script/Code.gs` (pestañas `Categorias`, `Productos`, `Lista`, `Compras`) |
| Sin conexión | `sw.js`, `manifest.webmanifest` |

Fecha y hora de cada compra:
- `fecha` es el día de la compra (Hoy, Ayer u otro día).
- `registrado` es la fecha y hora exactas en que se anotó (hora de Lima). La pone la app y, si faltara, el
  servidor; al editar la compra nunca cambia.

Reglas de la analítica:
- Los montos se suman en céntimos para evitar errores de decimales.
- El mes en curso se compara con el mes anterior **hasta el mismo día**.
- Las compras sin precio se cuentan aparte y no suman al total.
- La frecuencia automática es la mediana de los últimos intervalos entre compras (desde 3 compras).

## Desarrollo
Sin dependencias ni compilación: es HTML, CSS y JavaScript.

```bash
node --test tests/*.test.mjs          # pruebas de analítica y del servidor (con una hoja simulada)
node tests/servidor-local.mjs         # app en http://localhost:8765 con Apps Script simulado en /api
node tests/e2e.mjs [carpeta]          # dos celulares compartiendo la lista (requiere Playwright)
node tests/e2e-extra.mjs              # categorías, productos, Gastos, CSV y botón atrás
node tests/e2e-hoja.mjs               # hoja ya preparada: conectar, "¿Quién eres?" y permisos
node tests/qa-casos-borde.mjs         # casos borde: repetidos, texto con HTML, enlace pegado, "Comprado hoy"...
node tests/qa-visual.mjs <carpeta>    # capturas en 4 equipos y medición de desbordes y botones chicos
```

Los datos de `tests/demo.mjs` son de ejemplo y solo se usan para capturas.
