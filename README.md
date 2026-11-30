# Pieza DATOS — alternativa2 · Tienda UCJC (DFE 76042)

Implementación **alternativa2** de la pieza **Datos** (compite en A/B testing con la alternativa1).

## Equipo

| # | Integrante |
|---|------------|
| 1 | Juan Pedro Fabo…  |
| 2 | Pablo bLANCO |
| 3 | Gonzalo Civera |

**Responsable:** Juan Pedro Fabo…

**Custom element:** `<ucjc-pedidos>`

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
