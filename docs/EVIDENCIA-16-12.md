# Evidencia · secuencia de integración del 16/12 (Grupo 5 · Juampee)

Piezas: **Identidad B v0.6.0 · Descubrimiento C v0.5.0 · Datos B v0.8.0** (contratos `v0.2.17`, shell `v0.3.20`).

| Pieza | `remote.js` |
| --- | --- |
| Identidad B | https://juampee.github.io/ucjc-identidad-plus/v0.6.0/remote.js |
| Descubrimiento C | https://juampee.github.io/descubrimiento-muy-mejorado/v0.5.0/remote.js |
| Datos B | https://juampee.github.io/ucjc-datos-alt2/v0.8.0/remote.js |

**Query usada:** `?identidad=b&descubrimiento=c&compra=c&datos=b` (repetida con `compra=b`: mismo resultado).

## Los 8 pasos

| Paso | Qué se hizo | Qué pasó (consola `[evento ucjc]` y pantalla) | Captura |
| --- | --- | --- | --- |
| 1 | Login demo (inicio rápido de Identidad B) | `sesion-cambiada@1` con usuario · Datos: `lista-pedidos-cambiada@2` causa `login` | [1-login](evidencia/1-login.png) |
| 2 | EUR · añadir camiseta | `moneda-cambiada@1` · `anadir-al-carrito@1` (19,99) + `@2` (19,99 EUR) · Compra: 1 línea | |
| 3 | USD · misma camiseta · EUR · otra vez | `anadir-al-carrito@2` con 21,99 USD y 19,99 EUR · Compra: **1 línea · cantidad 3** (Opción A) · Descubrimiento: «En el carrito (3)» | [descubrimiento](evidencia/2-3-descubrimiento-en-carrito.png) · [compra](evidencia/3-compra-1-linea-cantidad-3.png) |
| 4 | Confirmar pedido | `pedido-confirmado@2` con una sola `moneda` · `carrito-cambiado@2` vacío | |
| 5 | Mirar Mis pedidos | `lista-pedidos-cambiada@2` causa `pedido`, `revision` 2 · el pedido se ve | [5-datos](evidencia/5-datos-mis-pedidos.png) |
| 6 | Logout | `lista-pedidos-cambiada@2` usuario `null`, causa `logout` · Datos sin ningún pedido en pantalla | [6-datos](evidencia/6-datos-tras-logout.png) |
| 7 | Login otra vez | `lista-pedidos-cambiada@2` causa `login`, `revision` 3 · vuelve el pedido (persistido en IndexedDB) · Identidad: «1 pedido» | [7-datos](evidencia/7-datos-tras-login.png) · [7-identidad](evidencia/7-identidad-contador.png) |
| 8 | Preferencias: inglés | `preferencias-cambiadas@1` · Identidad, Descubrimiento, Compra C y Datos cambian de idioma | [8-ingles](evidencia/8-ingles.png) |

## Extracto de la consola

```text
[evento ucjc] ucjc:datos:lista-pedidos-cambiada@2 {usuarioId: null, totalPedidos: 0, ultimoPedidoId: null, momento: 2026-12-15T15:29:33.432Z, causa: carga}
[evento ucjc] ucjc:datos:lista-pedidos-cambiada@2 {usuarioId: u-8d1737a67be4, totalPedidos: 0, ultimoPedidoId: null, momento: 2026-12-15T15:29:36.479Z, causa: login}
[evento ucjc] ucjc:descubrimiento:anadir-al-carrito@2 {productoId: prod-101, nombre: Camiseta Técnica UCJC, precio: 19.99, cantidad: 1, moneda: EUR}
[evento ucjc] ucjc:descubrimiento:anadir-al-carrito@2 {productoId: prod-101, nombre: Camiseta Técnica UCJC, precio: 21.99, cantidad: 1, moneda: USD}
[evento ucjc] ucjc:compra:pedido-confirmado@2 {pedidoId: PED-20261215-AD750E, usuarioId: u-8d1737a67be4, creadoEn: 2026-12-15T15:29:43.696Z, moneda: EUR, total: 59.97}
[evento ucjc] ucjc:datos:lista-pedidos-cambiada@2 {usuarioId: u-8d1737a67be4, totalPedidos: 1, ultimoPedidoId: PED-20261215-AD750E, momento: 2026-12-15T15:29:43.752Z, causa: pedido}
[evento ucjc] ucjc:datos:lista-pedidos-cambiada@2 {usuarioId: null, totalPedidos: 0, ultimoPedidoId: null, momento: 2026-12-15T15:29:45.492Z, causa: logout}
[evento ucjc] ucjc:datos:lista-pedidos-cambiada@2 {usuarioId: u-8d1737a67be4, totalPedidos: 1, ultimoPedidoId: PED-20261215-AD750E, momento: 2026-12-15T15:29:47.224Z, causa: login}
```

Consola completa: [evidencia/consola.txt](evidencia/consola.txt).

## Tests

| Pieza | Tests | Ficheros |
| --- | --- | --- |
| Identidad B | 35 | `test/contratos.test.js`, `test/v2.test.js`, `test/element.test.js`, `test/store.test.js` |
| Descubrimiento C | 45 | `test/contratos.test.js`, `test/v2.test.js`, `test/descubrimiento.test.js` |
| Datos B | 40 | `src/datos-b.v2.test.js`, `src/datos-b.contratos.test.js`, `src/datos-b.test.js` |

Cada evento firmado tiene al menos un test (campos exactos, reacción en pantalla y desmontaje).

## Deuda honesta

- Los textos del modo Black Friday de Descubrimiento C y los mensajes de error de Identidad B siguen solo en español.
- Idiomas: español e inglés; otro idioma usa inglés con su formato de fecha.
- `revision` se guarda en el navegador (localStorage): si se borra, la serie vuelve a empezar en 1 y un consumidor que siga abierto ignoraría los anuncios hasta superar su última revisión.
- Datos B, con sesión, enseña el panel de toda la tienda (pedidos de todos los clientes, correos ocultos): no hay rol de administrador real.
