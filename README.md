# Pieza DATOS — alternativa2 · Tienda UCJC (DFE 76042)

Implementación **alternativa2** de la pieza **Datos** (compite en A/B testing con la alternativa1).

## Equipo

| # | Integrante |
|---|------------|
| 1 | Juan Pedro Faba Prados |
| 2 | Pablo Blanco |
| 3 | Gonzalo Civera |

**Responsable:** Juan Pedro Faba Prados

**Custom element:** `<ucjc-pedidos>`

## Versión actual: v0.8.0

Evidencia de la secuencia del 16/12 (8 pasos, capturas, consola y deuda): [docs/EVIDENCIA-16-12.md](docs/EVIDENCIA-16-12.md).

`remote.js`: https://juampee.github.io/ucjc-datos-alt2/v0.8.0/remote.js

Shell `v0.3.20` · contratos `v0.2.17` · 40 tests (`npm test`).

### Nuevo en v0.8.0 (contratos `@2` del 14/12)

| Evento | Qué hace Datos |
| --- | --- |
| Manda `ucjc:datos:lista-pedidos-cambiada@2` `{ usuarioId, totalPedidos, ultimoPedidoId, momento, causa, revision }` | Junto al `@1`, en el mismo instante. `causa`: `carga` (al montar con o sin sesión, al reenviar a piezas que cargan tarde y con «Actualizar lista»), `login`, `logout` o `pedido`. `revision`: entero que siempre crece, una serie por usuario y otra para `null`; se guarda en el navegador para que siga creciendo tras recargar. La sesión que Identidad reenvía no se anuncia dos veces, y el `@1` + `@2` de un mismo pedido dan un solo anuncio. |
| Escucha `ucjc:compra:carrito-cambiado@2` | «Tienes un carrito sin terminar · 3 unidades · 65,97 US$»: importe en la moneda del carrito. En cuanto llega un `@2`, el `@1` ya no manda. Un `@2` con moneda fuera de EUR/USD/GBP se ignora. |
| Sin sesión | El panel no enseña ningún pedido: solo «Mis pedidos» vacío y «Panel de la tienda cerrado». Al volver a entrar vuelven los pedidos (IndexedDB). |


### Secuencia de integración del 16/12 (probada en el shell real)

Query: `?identidad=b&descubrimiento=c&compra=c&datos=b` (también probada con `compra=b`).

| Paso | Resultado |
| --- | --- |
| 1 Login demo | `sesion-cambiada@1` · Datos: `lista@2` causa `login` |
| 2–3 EUR → USD → EUR + misma camiseta | `anadir-al-carrito@1` + `@2` (19,99 EUR · 21,99 USD · 19,99 EUR) · Compra: **1 línea · cantidad 3** · Descubrimiento: «En el carrito (3)» |
| 4 Confirmar | `pedido-confirmado@2` con una moneda · `carrito-cambiado@2` vacío |
| 5 Mis pedidos | `lista@2` causa `pedido`, revision 2 · el pedido se ve |
| 6 Logout | `lista@2` usuario `null`, causa `logout` · Datos sin ningún pedido en pantalla |
| 7 Login otra vez | `lista@2` causa `login`, revision 3 · vuelve el pedido (IndexedDB) |
| 8 Preferencias | inglés: Identidad, Descubrimiento, Compra C y Datos cambian de idioma |

### Qué manda

| Evento | Cuándo |
| --- | --- |
| `ucjc:datos:lista-pedidos-cambiada@1` `{ usuarioId, totalPedidos, ultimoPedidoId, momento }` | Al cargar la pieza (y otra vez cuando se monta una pieza que llega tarde, como Compra), al iniciar sesión, al cerrar sesión (`usuarioId: null`, `0`, `null`), al recibir un pedido confirmado y al pulsar «Actualizar lista». |

### Qué escucha y qué se ve

| Evento | Reacción visible |
| --- | --- |
| `ucjc:identidad:sesion-cambiada@1` | «Mis pedidos» con los pedidos de esa persona. Al cerrar sesión la lista queda **vacía** («Sesión cerrada: la lista está vacía») y se cierran los detalles y la búsqueda. |
| `ucjc:compra:pedido-confirmado@1` y `@2` | El pedido se guarda una sola vez (el `@2` aporta moneda y campaña), sale el primero y se anuncia la lista. |
| `ucjc:descubrimiento:campana-cambiada@1` | Cartel de campaña activa; los pedidos nuevos se guardan con esa campaña. |
| `ucjc:descubrimiento:moneda-cambiada@1` | «Catálogo en USD» bajo el título. |
| `ucjc:compra:carrito-cambiado@1` | Aviso «Tienes un carrito sin terminar · 2 unidades»; desaparece con el carrito vacío. |
| `ucjc:identidad:preferencias-cambiadas@1` | Textos en español o inglés (otro idioma: inglés con sus fechas), fechas e importes al estilo del idioma, y modo compacto. |
| `ucjc:descubrimiento:seleccion-cambiada@1` | «Estás mirando Gorra bordada · Ya lo pediste en PED-125» (sin sesión: en cuántos pedidos de la tienda está). Se quita al cerrar la ficha. |
| `ucjc:compra:checkout-iniciado@1` | Aviso «Pedido en curso · 2 unidades · 39,98 US$» hasta que llega el pedido confirmado o se vacía el carrito. |

Todo se emite con `ucjcCampus.emitir` y se escucha con `ucjcCampus.escuchar`, así que se ve en la consola como `[evento ucjc]`. `disconnectedCallback` quita todos los oyentes.

### Tests (uno o más por evento)

`src/datos-b.contratos.test.js` (17) y `src/datos-b.test.js` (9): campos exactos de la lista, lista vacía tras cerrar sesión (en el panel y en «Mis pedidos»), pedido nuevo, botón actualizar, carrito, idioma y densidad, selección con y sin sesión, checkout, @1 + @2 sin duplicados aunque lleguen a la vez, campus sin colores a mano y desmontaje.

### Lo que no ha dado tiempo

- Los textos solo están en español e inglés; otros idiomas usan inglés con su formato de fecha.
- El panel de administración sigue visible sin sesión (los correos van ocultos).

### Historial

- **v0.8.0:** `lista-pedidos-cambiada@2` (causa + revision) y `carrito-cambiado@2`; sin sesión no se ve ningún pedido; 40 tests.
- **v0.7.0:** los cinco contratos del 09/12; «Mis pedidos» siempre arriba y vacío al cerrar sesión; cola de escritura para que `@1` y `@2` no se pisen; el pedido nuevo sale el primero y se actualizan las demás copias de la pieza sin recargar.

## Qué POSEE la pieza

1. Número de identificación del pedido.
2. Mostrar detalles de pedido y estado.
3. Recibir el pedido.

## Qué NO posee

| Cosa | Equipo dueño |
|------|--------------|
| Permisos, roles y datos de usuarios | Identidad |
| Stock y prendas (catálogo) | Descubrimiento |
| Devoluciones y pago | Compra |

## Uso

```html
<ucjc-pedidos></ucjc-pedidos>                   <!-- panel completo (por defecto, desde v0.4.1) -->
<ucjc-pedidos modo="admin"></ucjc-pedidos>      <!-- lo mismo, explícito -->
<ucjc-pedidos modo="pedido"></ucjc-pedidos>     <!-- solo «Mis pedidos» del usuario con sesión -->
<ucjc-pedidos modo="pedido" pedido-id="123"></ucjc-pedidos>
<script type="module" src="https://<url-de-la-release>/src/ucjc-datos.js"></script>
```

Demo local: `python3 -m http.server 8000` y abrir `http://localhost:8000`.

## Datos (IndexedDB `ucjc-datos-alt2`)

- `pedidos`: `id, userId, prenda, estado, total, fecha, descuentoEmpleado, moneda, campana`

**v0.6.0:** escucha también `pedido-confirmado@2` (moneda y campaña; si llegan @1 y @2 del mismo pedido se guarda uno), cartel de campaña activa con botón para ocultarlo, «Mis pedidos» arriba cuando hay sesión, detalle de productos de cada pedido (desplegable), búsqueda también por producto y moneda del catálogo (`moneda-cambiada@1`).

**v0.5.0:** estilo con los tokens del campus (`presentacion-campus@1`: 0 colores a mano, sin fuente propia), buscador de pedidos y clientes (texto sin tildes + filtro de estado + filtro de campaña, con resaltado), KPIs nuevos, reparto por campaña en barras y correos ocultos en el panel.

**Campaña** (v0.4.0): cada pedido muestra si se hizo en Black Friday, San Valentín, Navidad, Rebajas de enero, Vuelta al campus o en temporada Normal. Detalle en [CONTRATOS.md](CONTRATOS.md).
- `usuarios` y `roles`: recibidos de Identidad (por seguridad, Identidad nos pasa los datos de usuario).
- `sesiones`: sesiones guardadas.

API JS (`import { datos } from './src/ucjc-datos.js'`): `pedidosGuardados(idUser)`, `sesionesGuardadas()`, `guardarPedido(pedido)`.

## Contratos

Ver [CONTRATOS.md](CONTRATOS.md). Formato: `ucjc:<pieza>:<verbo>@1`.

## Seguimiento

Estimaciones y tiempos reales en [TIEMPOS.md](TIEMPOS.md).

## Estructura

```
ucjc-datos-alt2/
├── src/ucjc-datos.js   # custom element <ucjc-pedidos> (único archivo que cargará el shell)
├── index.html          # demo local de la pieza sola, con datos fijos
├── package.json
├── README.md           # este archivo
├── CONTRATOS.md        # eventos ucjc:<pieza>:<verbo>@1 (propuesta)
└── TIEMPOS.md          # estimaciones y tiempos reales
```

Cuando el shell defina su contrato de carga, solo habrá que adaptar la URL del script de la release (``dist/remote.js` en el tag correspondiente).

## Cómo se publica (contrato de carga del shell)

Requisito: **Node ≥ 20** (el workflow usa Node 22). Custom element canónico: **`<ucjc-pedidos>`**.

1. `npm ci && npm run build` → genera `dist/remote.js`.
2. Etiquetar: `git tag v0.2.0 && git push origin v0.2.0`.
3. Actions publica en `gh-pages/v0.2.0/`.
4. *Settings → Pages* → rama **`gh-pages`**, carpeta **`/`**.

URL esperada: `https://juampee.github.io/ucjc-datos-alt2/v0.2.0/remote.js`.

Los nombres de eventos se alinean en otra PR cuando el PR #2 de contratos esté firmado.

### Tests

```bash
npm test
```

Comprueban el custom element, el `export default` y el flujo mínimo de eventos `@1`.
