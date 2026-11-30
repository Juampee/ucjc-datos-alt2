/**
 * <ucjc-pedidos> — Pieza DATOS (alternativa2) · DFE (76042) · Tienda UCJC
 *
 * Custom element en Vanilla JS, sin dependencias ni build.
 * Persistencia: IndexedDB (base "ucjc-datos-alt2").
 *
 * Atributos:
 *   (sin modo) o modo="admin" -> panel completo (KPIs, campañas, pedidos, usuarios, roles, sesiones). Es lo que sale en la tienda.
 *   modo="pedido"  -> «Mis pedidos» del usuario con sesión (o un pedido con pedido-id="123")
 *
 * Eventos que CONSUME (canon @1 del PR de contratos):
 *   ucjc:compra:pedido-confirmado@1   { pedidoId, usuarioId, creadoEn, total, lineas[], moneda? }
 *   ucjc:identidad:sesion-cambiada@1  { autenticado, usuario|null, momento? }
 *   ucjc:descubrimiento:campana-cambiada@1 { activa, codigo, etiqueta, momento }  (propuesto, opcional)
 *
 * Campaña de cada pedido: si Descubrimiento ha anunciado una campaña activa, se usa esa;
 * si no, se deduce de la fecha del pedido (Black Friday, San Valentín, Navidad…); si no cae en ninguna, «Normal».
 *
 * Nota: la vista admin sigue usando IndexedDB local; ya no depende de
 * listados masivos de usuarios por el bus.
 */

const DB_NAME = 'ucjc-datos-alt2';
const DB_VERSION = 1;

/* ------------------------------ Base de datos ----------------------------- */

function abrirDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('pedidos')) {
        const s = db.createObjectStore('pedidos', { keyPath: 'id' });
        s.createIndex('userId', 'userId');
      }
      if (!db.objectStoreNames.contains('usuarios')) {
        db.createObjectStore('usuarios', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('roles')) {
        db.createObjectStore('roles', { keyPath: 'nombre' });
      }
      if (!db.objectStoreNames.contains('sesiones')) {
        db.createObjectStore('sesiones', { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(store, modo, fn) {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, modo);
    const res = fn(t.objectStore(store));
    t.oncomplete = () => resolve(res && 'result' in res ? res.result : undefined);
    t.onerror = () => reject(t.error);
  });
}

export const datos = {
  todos: (store) => tx(store, 'readonly', (s) => s.getAll()),
  guardar: (store, obj) => tx(store, 'readwrite', (s) => s.put(obj)),
  borrarTodo: (store) => tx(store, 'readwrite', (s) => s.clear()),

  /** pedidos_guardados(id_user) -> [Pedido{id, fecha, estado, ...}] */
  async pedidosGuardados(userId) {
    const todos = await this.todos('pedidos');
    return userId == null ? todos : todos.filter((p) => p.userId === userId);
  },

  /** sesiones_guardadas() -> [Sesion] */
  sesionesGuardadas: () => datos.todos('sesiones'),

  /** guardar_pedido(pedido) */
  async guardarPedido(pedido) {
    const p = { descuentoEmpleado: 0, ...pedido };
    await this.guardar('pedidos', p);
    return p;
  },
};

/** Datos de ejemplo de la pantalla mínima de la Hoja A (PED-123, PED-124). */
async function sembrarSiVacio() {
  if ((await datos.todos('pedidos')).length) return;
  const demo = [
    { id: 'PED-123', userId: 'u1', prenda: 'Camiseta UCJC', estado: 'en reparto', total: 19.9, fecha: '2026-10-12', descuentoEmpleado: 0 , lineas: [{ productoId: 'prod-101', nombre: 'Camiseta Técnica UCJC', precio: 19.9, cantidad: 1 }] },
    { id: 'PED-124', userId: 'u2', prenda: 'Sudadera UCJC', estado: 'pagado', moneda: 'USD', total: 39.5, fecha: '2026-10-14', descuentoEmpleado: 10 , lineas: [{ productoId: 'prod-102', nombre: 'Sudadera con capucha', precio: 39.5, cantidad: 1 }] },
    { id: 'PED-125', userId: 'u1', prenda: 'Gorra UCJC', estado: 'entregado', total: 12, fecha: '2026-10-20', descuentoEmpleado: 0 , lineas: [{ productoId: 'prod-109', nombre: 'Gorra bordada', precio: 12, cantidad: 1 }] },
    { id: 'PED-126', userId: 'u3', prenda: 'Mochila UCJC', estado: 'preparando', moneda: 'GBP', total: 34, fecha: '2026-10-28', descuentoEmpleado: 15 , lineas: [{ productoId: 'prod-105', nombre: 'Mochila UCJC', precio: 29.5, cantidad: 1 }, { productoId: 'prod-106', nombre: 'Cuaderno A4', precio: 4.5, cantidad: 1 }] },
    { id: 'PED-127', userId: 'u1', prenda: 'Sudadera con capucha', estado: 'pagado', total: 19.98, fecha: '2026-11-27', descuentoEmpleado: 0, campana: { codigo: 'black-friday-2026', etiqueta: 'Black Friday' } , lineas: [{ productoId: 'prod-102', nombre: 'Sudadera con capucha', precio: 19.98, cantidad: 1 }] },
    { id: 'PED-128', userId: 'u3', prenda: 'Taza de graduación', estado: 'entregado', total: 9.95, fecha: '2026-02-14', descuentoEmpleado: 0 , lineas: [{ productoId: 'prod-107', nombre: 'Taza de graduación', precio: 9.95, cantidad: 1 }] },
    { id: 'PED-129', userId: 'u2', prenda: 'Bufanda de punto', estado: 'entregado', moneda: 'USD', total: 16, fecha: '2025-12-20', descuentoEmpleado: 10 , lineas: [{ productoId: 'prod-113', nombre: 'Bufanda de punto', precio: 16, cantidad: 1 }] },
  ];
  for (const p of demo) await datos.guardar('pedidos', p);
  await datos.guardar('usuarios', { id: 'u1', nombre: 'Ana Ruiz', email: 'ana@ucjc.edu', rol: 'cliente' });
  await datos.guardar('usuarios', { id: 'u2', nombre: 'Luis Pérez', email: 'luis@ucjc.edu', rol: 'empleado' });
  await datos.guardar('usuarios', { id: 'u3', nombre: 'Marta Gil', email: 'marta@ucjc.edu', rol: 'cliente' });
  await datos.guardar('roles', { nombre: 'cliente', permisos: ['ver-pedidos-propios'] });
  await datos.guardar('roles', { nombre: 'empleado', permisos: ['ver-pedidos-propios', 'descuento'] });
  await datos.guardar('roles', { nombre: 'admin', permisos: ['*'] });
}

/* ------------------------------- Componente ------------------------------- */

const MONEDAS = ['EUR', 'USD', 'GBP'];
/** Moneda ISO 4217 permitida; si no viene o no se reconoce, se entiende EUR (contrato: campo opcional). */
export const normalizarMoneda = (m) => {
  const c = String(m ?? '').trim().toUpperCase();
  return MONEDAS.includes(c) ? c : 'EUR';
};
const dinero = (n, moneda) =>
  Number(n || 0).toLocaleString('es-ES', { style: 'currency', currency: normalizarMoneda(moneda) });
/** Suma por moneda (no se mezclan monedas distintas): una línea por moneda. */
const ingresosPorMoneda = (pedidos) => {
  const t = {};
  pedidos.forEach((p) => { const m = normalizarMoneda(p.moneda); t[m] = (t[m] || 0) + Number(p.total || 0); });
  const claves = Object.keys(t);
  return claves.length ? claves.map((m) => dinero(t[m], m)).join('<br>') : dinero(0, 'EUR');
};
/* -------------------------------- Campañas -------------------------------- */

/** Black Friday = viernes siguiente al 4.º jueves de noviembre, hasta el Cyber Monday (4 días). */
function rangoBlackFriday(anio) {
  const d = new Date(Date.UTC(anio, 10, 1));
  const primerJueves = 1 + ((4 - d.getUTCDay() + 7) % 7);
  const viernes = primerJueves + 21 + 1;
  const ini = Date.UTC(anio, 10, viernes);
  return [ini, ini + 3 * 86400000];
}

export const CAMPANAS = {
  'black-friday': { etiqueta: 'Black Friday', clase: 'c-bf' },
  'san-valentin': { etiqueta: 'San Valentín', clase: 'c-sv' },
  navidad: { etiqueta: 'Navidad', clase: 'c-nav' },
  rebajas: { etiqueta: 'Rebajas de enero', clase: 'c-reb' },
  'vuelta-campus': { etiqueta: 'Vuelta al campus', clase: 'c-vc' },
  normal: { etiqueta: 'Normal', clase: 'c-normal' },
};

/** Deduce la campaña a partir de la fecha del pedido (YYYY-MM-DD o ISO). */
export function campanaDeFecha(fecha) {
  const t = Date.parse(String(fecha || '').slice(0, 10) + 'T00:00:00Z');
  if (Number.isNaN(t)) return { codigo: 'normal', etiqueta: 'Normal' };
  const f = new Date(t);
  const anio = f.getUTCFullYear(); const mes = f.getUTCMonth() + 1; const dia = f.getUTCDate();
  const [bi, bf] = rangoBlackFriday(anio);
  const c = (id) => ({ codigo: id === 'normal' ? 'normal' : `${id}-${anio}`, etiqueta: CAMPANAS[id].etiqueta });
  if (t >= bi && t <= bf) return c('black-friday');
  if (mes === 2 && dia >= 7 && dia <= 14) return c('san-valentin');
  if ((mes === 12 && dia >= 1) || (mes === 1 && dia <= 6)) return c('navidad');
  if (mes === 1) return c('rebajas');
  if (mes === 9) return c('vuelta-campus');
  return c('normal');
}

/** Campaña guardada en el pedido o, si no la tiene (pedidos antiguos), la que corresponde a su fecha. */
export const campanaDe = (p) => (p && p.campana && p.campana.etiqueta ? p.campana : campanaDeFecha(p && p.fecha));

const claseCampana = (c) => {
  const id = Object.keys(CAMPANAS).find((k) => String(c.codigo || '').startsWith(k));
  return (CAMPANAS[id] || CAMPANAS.normal).clase;
};

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ------------------------- Presentación (contrato presentacion-campus@1) -------------------------
 * Todo color, fuente, radio y espacio sale de los tokens --ucjc-* del shell, con su valor de reserva.
 * Los tonos suaves se mezclan desde esos tokens con color-mix(). Sin declaraciones forzadas ni fuente propia. */
const T = {
  ink: 'var(--ucjc-ink, #1a242c)', muted: 'var(--ucjc-muted, #5a6a76)', fog: 'var(--ucjc-fog, #f3f6f4)',
  mist: 'var(--ucjc-mist, #e6ece8)', panel: 'var(--ucjc-panel, #fbfcfb)', brand: 'var(--ucjc-brand, #0b3d4a)',
  bright: 'var(--ucjc-brand-bright, #146b7a)', leaf: 'var(--ucjc-leaf, #2f6f4e)', warn: 'var(--ucjc-warn, #8a3a3a)',
  sans: 'var(--ucjc-font-sans, "Segoe UI", sans-serif)', display: 'var(--ucjc-font-display, Georgia, serif)',
  radius: 'var(--ucjc-radius, 6px)', space: 'var(--ucjc-space, 0.75rem)', spaceLg: 'var(--ucjc-space-lg, 1.25rem)',
  ease: 'var(--ucjc-ease, cubic-bezier(.2, .8, .2, 1))',
};
T.edge = `var(--ucjc-edge, color-mix(in srgb, ${T.brand} 14%, transparent))`;
const al = (t, pct) => `color-mix(in srgb, ${t} ${pct}%, transparent)`;
const mx = (t1, pct, t2) => `color-mix(in srgb, ${t1} ${pct}%, ${t2})`;
const sp = (k) => `calc(${T.space} * ${k})`;
const chip = (t) => `background:${mx(t, 14, T.panel)};color:${mx(t, 85, T.ink)};border:1px solid ${al(t, 28)}`;

const ESTILOS = `
  :host { display:block; width:100%; min-width:0; contain:inline-size; font-family:${T.sans}; color:${T.ink}; }
  * { box-sizing:border-box; }
  [hidden] { display:none; }
  .wrap { container-type:inline-size; container-name:datos; background:${T.fog}; border:1px solid ${T.edge}; border-radius:calc(${T.radius} * 2); padding:${T.spaceLg}; }
  header { display:flex; align-items:flex-start; justify-content:space-between; gap:${T.space}; flex-wrap:wrap; margin-bottom:${T.spaceLg}; }
  .eyebrow { margin:0 0 4px; font-size:.68rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:${T.bright}; }
  h2 { margin:0; font-family:${T.display}; font-weight:800; font-size:1.9rem; line-height:1; letter-spacing:-.02em; color:${T.brand}; }
  .sub { color:${T.muted}; font-size:.82rem; margin-top:${sp(.4)}; }
  .badge { background:${T.brand}; color:${T.panel}; border-radius:${T.radius}; padding:${sp(.35)} ${sp(.8)}; font-size:.7rem; font-weight:700; letter-spacing:.08em; }
  .camp-activa { display:inline-flex; align-items:center; gap:${sp(.5)}; margin-top:${sp(.6)}; font-size:.8rem; color:${T.muted}; }
  .camp-activa i { width:7px; height:7px; border-radius:50%; background:${T.warn}; box-shadow:0 0 0 4px ${al(T.warn, 18)}; }
  .kpis { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:${T.space}; margin-bottom:${T.space}; }
  .kpi { background:${T.panel}; border:1px solid ${T.edge}; border-radius:${T.radius}; padding:${sp(1.1)} ${sp(1.3)}; position:relative; overflow:hidden; }
  .kpi::after { content:""; position:absolute; left:0; top:0; bottom:0; width:3px; background:${T.bright}; }
  .kpi span { color:${T.muted}; font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.1em; }
  .kpi b { display:block; margin-top:${sp(.4)}; font-family:${T.display}; font-weight:700; font-size:2rem; line-height:1.05; color:${T.brand}; font-variant-numeric:tabular-nums lining-nums; }
  .kpi b.multi { font-size:1.05rem; line-height:1.45; }
  .kpi small { display:block; margin-top:2px; color:${T.muted}; font-size:.74rem; }
  .card { background:${T.panel}; border:1px solid ${T.edge}; border-radius:${T.radius}; padding:${T.spaceLg}; margin-bottom:${T.space}; min-width:0; }
  .card-cab { display:flex; justify-content:space-between; align-items:baseline; gap:${T.space}; margin-bottom:${T.space}; flex-wrap:wrap; }
  .card h3 { margin:0; font-family:${T.display}; font-weight:700; font-size:1.15rem; color:${T.brand}; }
  .cuenta { font-size:.76rem; color:${T.muted}; }
  .tabla { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:.86rem; }
  th { text-align:left; color:${T.muted}; font-weight:700; font-size:.66rem; text-transform:uppercase; letter-spacing:.1em; padding:${sp(.6)} ${sp(.7)}; border-bottom:1px solid ${T.edge}; white-space:nowrap; }
  td { padding:${sp(.75)} ${sp(.7)}; border-bottom:1px solid ${T.mist}; white-space:nowrap; }
  td.largo { white-space:normal; min-width:140px; }
  tbody tr { transition:background .2s ${T.ease}; }
  tbody tr:hover { background:${mx(T.bright, 5, T.panel)}; }
  tr:last-child td { border-bottom:none; }
  .id { font-weight:700; color:${T.brand}; font-variant-numeric:tabular-nums; }
  .num { text-align:right; font-variant-numeric:tabular-nums lining-nums; }
  .total { font-weight:700; }
  .vacio { color:${T.muted}; padding:${T.spaceLg} ${sp(.3)}; text-align:center; font-style:italic; }
  mark { background:${al(T.bright, 22)}; color:inherit; border-radius:3px; padding:0 1px; }
  .estado, .campana, .moneda, .rol { display:inline-block; padding:2px ${sp(.6)}; border-radius:${T.radius}; font-size:.72rem; font-weight:600; white-space:nowrap; }
  .e-pagado { ${chip(T.bright)} } .e-preparando { ${chip(T.warn)} } .e-en-reparto { ${chip(T.brand)} } .e-entregado { ${chip(T.leaf)} } .e-otro { ${chip(T.muted)} }
  .c-bf { background:${T.ink}; color:${T.panel}; border:1px solid ${T.ink}; } .c-sv { ${chip(T.warn)} } .c-nav { ${chip(T.leaf)} }
  .c-reb { ${chip(T.bright)} } .c-vc { ${chip(T.brand)} } .c-normal { ${chip(T.muted)} }
  .moneda, .rol { ${chip(T.brand)} }
  .buscador { display:flex; gap:${sp(.6)}; flex-wrap:wrap; align-items:center; margin-bottom:${T.space}; }
  .caja-busqueda { flex:1 1 260px; display:flex; align-items:center; gap:${sp(.6)}; background:${T.panel}; border:1px solid ${T.edge}; border-radius:${T.radius}; padding:0 ${sp(.5)} 0 ${T.space}; color:${T.muted}; transition:border-color .2s, box-shadow .2s; }
  .caja-busqueda:focus-within { border-color:${T.bright}; box-shadow:0 0 0 4px ${al(T.bright, 14)}; }
  .caja-busqueda input { flex:1; min-width:0; border:0; outline:0; background:none; font:inherit; font-size:.9rem; padding:${sp(.85)} 0; color:${T.ink}; }
  .caja-busqueda button { padding:${sp(.3)} ${sp(.6)}; }
  .filtros { display:flex; gap:4px; flex-wrap:wrap; }
  .filtro { background:${T.panel}; color:${T.muted}; border:1px solid ${T.edge}; }
  .filtro[aria-pressed="true"] { background:${T.brand}; color:${T.panel}; border-color:${T.brand}; }
  select { font:inherit; font-size:.82rem; color:${T.ink}; background:${T.panel}; border:1px solid ${T.edge}; border-radius:${T.radius}; padding:${sp(.65)} ${sp(.8)}; }
  .barras { display:flex; flex-direction:column; gap:${sp(.6)}; }
  .barra { display:grid; grid-template-columns:140px 1fr 32px; align-items:center; gap:${T.space}; font-size:.82rem; }
  .barra i { display:block; height:8px; border-radius:${T.radius}; background:${T.mist}; overflow:hidden; }
  .barra i em { display:block; height:100%; border-radius:${T.radius}; background:${T.bright}; transition:width .8s ${T.ease}; }
  .barra b { text-align:right; font-variant-numeric:tabular-nums; }
  .acciones { display:flex; gap:${sp(.6)}; flex-wrap:wrap; margin-top:${T.space}; }
  button { font:inherit; font-size:.82rem; font-weight:600; border:1px solid ${T.brand}; border-radius:${T.radius}; padding:${sp(.65)} ${sp(1.1)}; cursor:pointer; background:${T.brand}; color:${T.panel}; transition:background .2s, border-color .2s, color .2s; }
  button:hover { background:${T.bright}; border-color:${T.bright}; }
  button.sec { background:${T.panel}; color:${T.brand}; border-color:${T.edge}; }
  button.sec:hover { border-color:${T.bright}; }
  .filtro:hover { color:${T.brand}; background:${T.fog}; border-color:${T.bright}; }
  button:focus-visible, input:focus-visible, select:focus-visible { outline:2px solid ${T.bright}; outline-offset:2px; }
  .grid2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:${T.space}; }
  .nota { margin:${sp(.6)} 0 0; font-size:.72rem; color:${T.muted}; }
  .abrir { width:22px; height:22px; padding:0; margin-right:${sp(.4)}; border-radius:${T.radius}; background:${T.panel}; color:${T.brand}; border:1px solid ${T.edge}; font-size:1rem; line-height:1; transition:transform .25s ${T.ease}, background .2s; vertical-align:middle; }
  .abrir:hover { background:${T.fog}; }
  tr.abierta .abrir { transform:rotate(90deg); background:${T.brand}; color:${T.panel}; border-color:${T.brand}; }
  tr.abierta td { border-bottom-color:transparent; background:${mx(T.bright, 5, T.panel)}; }
  tr.detalle td { background:${mx(T.bright, 5, T.panel)}; padding:0 ${sp(.7)} ${T.space} ${sp(2.6)}; white-space:normal; }
  table.lineas { font-size:.8rem; background:${T.panel}; border:1px solid ${T.edge}; border-radius:${T.radius}; }
  table.lineas th { padding:${sp(.45)} ${sp(.7)}; } table.lineas td { padding:${sp(.45)} ${sp(.7)}; background:${T.panel}; }
  .cartel { display:flex; justify-content:space-between; align-items:center; gap:${T.space}; flex-wrap:wrap; margin-bottom:${T.space}; padding:${T.spaceLg}; border-radius:${T.radius}; background:${T.ink}; color:${T.panel}; position:relative; overflow:hidden; }
  .cartel::after { content:""; position:absolute; inset:auto -10% -60% 40%; height:140%; background:radial-gradient(closest-side, ${al(T.bright, 45)}, transparent); pointer-events:none; }
  .cartel > * { position:relative; z-index:1; }
  .cartel p { margin:0; }
  .cartel-eti { font-size:.66rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:${mx(T.bright, 50, T.panel)}; }
  .cartel-tit { font-family:${T.display}; font-weight:800; font-size:1.8rem; line-height:1.1; letter-spacing:-.02em; }
  .cartel-sub { font-size:.8rem; color:${al(T.panel, 75)}; margin-top:2px; }
  button.claro { background:transparent; color:${T.panel}; border-color:${al(T.panel, 40)}; }
  button.claro:hover { background:${T.panel}; color:${T.ink}; border-color:${T.panel}; }
  .mios { border-left:3px solid ${T.leaf}; }
  .mios-lista { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:${sp(.6)}; }
  .mio { display:grid; grid-template-columns:auto 1fr; gap:2px ${sp(.6)}; align-items:center; padding:${sp(.7)}; border:1px solid ${T.edge}; border-radius:${T.radius}; font-size:.8rem; background:${T.fog}; }
  .mio b { color:${T.brand}; } .mio span:not(.estado) { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .mio strong { text-align:right; }
  @container datos (max-width:760px) {
    .kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .grid2 { grid-template-columns:1fr; }
    .barra { grid-template-columns:110px 1fr 28px; }
  }
  @container datos (max-width:420px) { .kpis { grid-template-columns:1fr; } h2 { font-size:1.5rem; } }
`;

/** Oculta el correo en el panel: a***@ucjc.edu (el panel se ve en la tienda sin iniciar sesión). */
const ocultarEmail = (e) => {
  const [u, d] = String(e || '').split('@');
  return d ? `${u.slice(0, 1)}***@${d}` : (e ? '***' : '—');
};
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ESTADOS = ['pagado', 'preparando', 'en reparto', 'entregado'];

class UcjcDatos extends HTMLElement {
  static get observedAttributes() { return ['modo', 'pedido-id']; }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._usuarioId = null;
    this._onPedido = (e) => this._recibirPedido(e.detail);
    this._onSesion = (e) => this._recibirSesion(e.detail);
    this._campana = null; // campaña activa anunciada por Descubrimiento (campana-cambiada@1)
    this._onCampana = (e) => this._recibirCampana(e.detail);
    this._onMoneda = (e) => { this._monedaCatalogo = normalizarMoneda(e.detail?.moneda); this.render(); };
    this._monedaCatalogo = null;
    this._cartelOculto = false;
    this._abiertos = new Set(); // pedidos con el detalle desplegado
    this._q = '';            // texto del buscador
    this._estado = 'todos';  // filtro de estado
    this._camp = 'todas';    // filtro de campaña
    this._cache = null;      // última lectura de IndexedDB (para filtrar sin volver a pintar todo)
  }

  connectedCallback() {
    if (window.ucjcCampus?.version !== '1') console.warn('[datos] sin campus: se usan los valores de reserva');
    // presentacion-campus@1: escuchar con ucjcCampus si está (devuelve la función para dejar de escuchar).
    const escuchar = (n, f) => {
      if (window.ucjcCampus?.version === '1') return window.ucjcCampus.escuchar(n, f);
      window.addEventListener(n, f);
      return () => window.removeEventListener(n, f);
    };
    this._bajas = [
      escuchar('ucjc:compra:pedido-confirmado@1', this._onPedido),
      escuchar('ucjc:identidad:sesion-cambiada@1', this._onSesion),
      escuchar('ucjc:descubrimiento:campana-cambiada@1', this._onCampana),
      escuchar('ucjc:compra:pedido-confirmado@2', this._onPedido),        // propuesto: moneda y campaña
      escuchar('ucjc:descubrimiento:moneda-cambiada@1', this._onMoneda),  // propuesto, opcional para Datos
    ];
    this._iniciar();
  }

  disconnectedCallback() {
    (this._bajas || []).forEach((baja) => baja());
    this._bajas = [];
  }

  /** Descubrimiento → Datos: campana-cambiada@1 (propuesto). Solo marca los pedidos que lleguen mientras esté activa. */
  _recibirCampana(d = {}) {
    this._campana = d.activa && d.etiqueta ? { codigo: String(d.codigo || ''), etiqueta: String(d.etiqueta) } : null;
    this._cartelOculto = false;
    this.render();
  }

  attributeChangedCallback() { if (this.isConnected) this.render(); }

  async _iniciar() {
    await sembrarSiVacio();
    await datos.guardar('sesiones', { inicio: new Date().toISOString(), modo: this.getAttribute('modo') || 'admin' });
    this.render();
  }

  /**
   * Compra → Datos: pedido-confirmado@1 y @2. Si llegan los dos para el mismo pedido, se guarda uno solo:
   * el @2 aporta la moneda y la campaña.
   */
  async _recibirPedido(d = {}) {
    if (!d.pedidoId) return;
    const lineas = Array.isArray(d.lineas) ? d.lineas : [];
    const primera = lineas[0] ? lineas[0].nombre + (lineas.length > 1 ? ` y ${lineas.length - 1} más` : '') : '—';
    const fecha = (d.creadoEn || new Date().toISOString()).slice(0, 10);
    const previo = (await datos.todos('pedidos')).find((p) => p.id === d.pedidoId);
    const campanaEv = typeof d['campaña'] === 'string' && d['campaña']
      ? { codigo: d['campaña'], etiqueta: (CAMPANAS[Object.keys(CAMPANAS).find((k) => d['campaña'].startsWith(k))] || { etiqueta: d['campaña'] }).etiqueta }
      : null;
    await datos.guardarPedido({
      estado: 'pagado',
      ...previo,
      fecha,
      campana: campanaEv || previo?.campana || this._campana || campanaDeFecha(fecha),
      id: d.pedidoId,
      total: d.total ?? previo?.total ?? 0,
      moneda: d.moneda ? normalizarMoneda(d.moneda) : (previo?.moneda || 'EUR'),
      userId: d.usuarioId ?? previo?.userId ?? this._usuarioId ?? null,
      prenda: primera,
      lineas: lineas.length ? lineas : (previo?.lineas || []),
    });
    this.render();
  }

  /** Identidad → Datos: sesion-cambiada@1 (filtra «Mis pedidos») */
  async _recibirSesion(d = {}) {
    if (!d.autenticado) {
      this._usuarioId = null;
      this.render();
      return;
    }
    this._usuarioId = d.usuario?.id ?? null;
    if (d.usuario?.id) {
      await datos.guardar('usuarios', {
        id: d.usuario.id,
        nombre: d.usuario.nombre || d.usuario.id,
        email: d.usuario.email || '',
        rol: 'cliente',
      });
    }
    this.render();
  }

  async render() {
    const modo = this.getAttribute('modo') || 'admin';
    const [pedidos, usuarios, roles, sesiones] = await Promise.all([
      datos.todos('pedidos'), datos.todos('usuarios'), datos.todos('roles'), datos.todos('sesiones'),
    ]);
    pedidos.sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)));
    this._cache = { pedidos, usuarios, roles, sesiones, modo };
    const cuerpo = modo === 'admin' ? this._vistaAdmin() : this._vistaPedido();
    // Conserva el foco del buscador si se vuelve a pintar mientras se escribe.
    const enfocado = this.shadowRoot.activeElement?.matches?.('[data-buscar]');
    this.shadowRoot.innerHTML = `<style>${ESTILOS}</style><div class="wrap">${cuerpo}</div>`;
    this._enlazar();
    this._pintarResultados();
    if (enfocado) { const i = this.shadowRoot.querySelector('[data-buscar]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }

  _enlazar() {
    const sr = this.shadowRoot;
    sr.querySelectorAll('[data-accion]').forEach((b) => b.addEventListener('click', () => this._accion(b.dataset.accion)));
    const input = sr.querySelector('[data-buscar]');
    input?.addEventListener('input', () => { this._q = input.value; this._pintarResultados(); });
    input?.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; this._q = ''; this._pintarResultados(); } });
    sr.querySelector('[data-limpiar]')?.addEventListener('click', () => { input.value = ''; this._q = ''; this._pintarResultados(); input.focus(); });
    sr.querySelectorAll('[data-estado]').forEach((b) => b.addEventListener('click', () => {
      this._estado = b.dataset.estado;
      sr.querySelectorAll('[data-estado]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      this._pintarResultados();
    }));
    sr.querySelector('[data-campana]')?.addEventListener('change', (e) => { this._camp = e.target.value; this._pintarResultados(); });
    sr.querySelector('[data-ocultar-cartel]')?.addEventListener('click', () => { this._cartelOculto = true; this.render(); });
    sr.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-abrir]');
      if (!b) return;
      const id = b.dataset.abrir;
      if (this._abiertos.has(id)) this._abiertos.delete(id); else this._abiertos.add(id);
      this._pintarResultados();
    });
  }

  /** Filtra pedidos por texto (id, prenda, usuario, estado, campaña, moneda, fecha), estado y campaña. */
  filtrarPedidos(lista, usuarios) {
    const q = norm(this._q).trim();
    const nombre = (id) => usuarios.find((u) => u.id === id)?.nombre ?? '';
    return lista.filter((p) => {
      if (this._estado !== 'todos' && norm(p.estado) !== norm(this._estado)) return false;
      const c = campanaDe(p);
      const tipo = Object.keys(CAMPANAS).find((k) => String(c.codigo || '').startsWith(k)) || 'normal';
      if (this._camp !== 'todas' && tipo !== this._camp) return false;
      if (!q) return true;
      const texto = norm([p.id, p.prenda, nombre(p.userId), p.userId, p.estado, c.etiqueta, normalizarMoneda(p.moneda), p.fecha, p.total, ...(p.lineas || []).map((l) => l.nombre)].join(' '));
      return q.split(/\s+/).every((palabra) => texto.includes(palabra));
    });
  }

  _resaltar(txt) {
    const base = esc(txt);
    const q = this._q.trim();
    if (!q) return base;
    let out = base;
    q.split(/\s+/).filter(Boolean).forEach((w) => {
      const re = new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
      out = out.replace(re, '<mark>$1</mark>');
    });
    return out;
  }

  _pintarResultados() {
    if (!this._cache) return;
    const { pedidos, usuarios, modo } = this._cache;
    const sr = this.shadowRoot;
    const base = modo === 'admin' ? pedidos : this._pedidosPropios();
    const lista = this.filtrarPedidos(base, usuarios);
    const cuerpo = sr.querySelector('[data-filas]');
    if (cuerpo) cuerpo.innerHTML = modo === 'admin' ? this._filasPedidos(lista, usuarios) : this._filasPropias(lista);
    const n = sr.querySelector('[data-cuenta]');
    if (n) n.textContent = this._q || this._estado !== 'todos' || this._camp !== 'todas'
      ? `${lista.length} de ${base.length} pedidos` : `${base.length} pedidos`;
    const lim = sr.querySelector('[data-limpiar]');
    if (lim) lim.hidden = !this._q;
    const filasU = sr.querySelector('[data-usuarios]');
    if (filasU) {
      const q = norm(this._q).trim();
      const us = usuarios.filter((u) => !q || q.split(/\s+/).every((w) => norm(`${u.id} ${u.nombre} ${u.rol}`).includes(w)));
      filasU.innerHTML = us.map((u) => `<tr><td class="id">${this._resaltar(u.id)}</td><td>${this._resaltar(u.nombre)}</td><td>${esc(ocultarEmail(u.email))}</td><td><span class="rol">${this._resaltar(u.rol)}</span></td></tr>`).join('')
        || '<tr><td colspan="4" class="vacio">Ningún usuario coincide.</td></tr>';
    }
  }

  _buscador(placeholder) {
    const campanas = Object.entries(CAMPANAS).map(([k, c]) => `<option value="${k}" ${this._camp === k ? 'selected' : ''}>${esc(c.etiqueta)}</option>`).join('');
    return `
      <div class="buscador" role="search">
        <label class="caja-busqueda">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" data-buscar placeholder="${placeholder}" aria-label="Buscar pedidos" value="${esc(this._q)}">
        </label>
        <div class="filtros" role="group" aria-label="Estado">
          ${['todos', ...ESTADOS].map((e) => `<button type="button" class="filtro" data-estado="${e}" aria-pressed="${this._estado === e}">${e === 'todos' ? 'Todos' : e[0].toUpperCase() + e.slice(1)}</button>`).join('')}
        </div>
        <select data-campana aria-label="Campaña"><option value="todas">Todas las campañas</option>${campanas}</select>
      </div>`;
  }

  async _accion(a) {
    if (a === 'demo') {
      const n = (await datos.todos('pedidos')).length + 123;
      await this._recibirPedido({
        pedidoId: `PED-${n}`,
        usuarioId: this._usuarioId || 'u-demo',
        creadoEn: new Date().toISOString(),
        total: +(10 + Math.random() * 50).toFixed(2),
        lineas: [{ productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 19.99, cantidad: 1 }],
      });
    } else if (a === 'reset') {
      for (const s of ['pedidos', 'usuarios', 'roles', 'sesiones']) await datos.borrarTodo(s);
      await sembrarSiVacio();
      this.render();
    }
  }

  _badge(estado) {
    const k = String(estado).toLowerCase().replace(/\s+/g, '-');
    const cls = ['pagado', 'preparando', 'en-reparto', 'entregado'].includes(k) ? `e-${k}` : 'e-otro';
    return `<span class="estado ${cls}">${this._resaltar(estado)}</span>`;
  }

  _chipCampana(p) {
    const c = campanaDe(p);
    return `<span class="campana ${claseCampana(c)}">${this._resaltar(c.etiqueta)}</span>`;
  }

  _avisoCampana() {
    const moneda = this._monedaCatalogo ? `<div class="camp-activa">Catálogo en <span class="moneda">${esc(this._monedaCatalogo)}</span></div>` : '';
    return moneda;
  }

  /** Cartel de campaña (campana-cambiada@1, firmado): se muestra mientras la campaña esté activa. */
  _cartel() {
    if (!this._campana || this._cartelOculto) return '';
    return `<div class="cartel" role="status">
      <div><p class="cartel-eti">Campaña activa</p><p class="cartel-tit">${esc(this._campana.etiqueta)}</p>
      <p class="cartel-sub">Los pedidos que lleguen ahora se guardan con esta campaña.</p></div>
      <button type="button" class="sec claro" data-ocultar-cartel>Ocultar cartel</button></div>`;
  }

  _filasPedidos(pedidos, usuarios) {
    if (!pedidos.length) return `<tr><td colspan="9" class="vacio">${this._q ? `Ningún pedido coincide con «${esc(this._q)}».` : 'Sin pedidos todavía.'}</td></tr>`;
    const nombre = (id) => usuarios.find((u) => u.id === id)?.nombre ?? '—';
    return pedidos.map((p) => `
      <tr class="${this._abiertos.has(p.id) ? 'abierta' : ''}">
        <td class="id"><button type="button" class="abrir" data-abrir="${esc(p.id)}" aria-expanded="${this._abiertos.has(p.id)}" aria-label="Ver productos de ${esc(p.id)}">›</button>${this._resaltar(p.id)}</td>
        <td class="largo">${this._resaltar(p.prenda)}</td>
        <td>${this._badge(p.estado)}</td>
        <td>${this._resaltar(nombre(p.userId))}</td>
        <td>${this._resaltar(p.fecha)}</td>
        <td>${this._chipCampana(p)}</td>
        <td class="num">${p.descuentoEmpleado ? esc(p.descuentoEmpleado) + ' %' : '—'}</td>
        <td><span class="moneda">${this._resaltar(normalizarMoneda(p.moneda))}</span></td>
        <td class="num total">${dinero(p.total, p.moneda)}</td>
      </tr>${this._filaDetalle(p, 9)}`).join('');
  }

  /** Detalle de productos del pedido (lineas[] de pedido-confirmado). */
  _filaDetalle(p, cols) {
    if (!this._abiertos.has(p.id)) return '';
    const ls = p.lineas || [];
    const cuerpo = ls.length
      ? `<table class="lineas"><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead><tbody>${ls.map((l) => `<tr><td>${this._resaltar(l.nombre)}</td><td class="num">${esc(l.cantidad)}</td><td class="num">${dinero(l.precio, p.moneda)}</td><td class="num">${dinero((l.precio || 0) * (l.cantidad || 0), p.moneda)}</td></tr>`).join('')}</tbody></table>`
      : '<p class="vacio">Sin detalle de productos.</p>';
    return `<tr class="detalle"><td colspan="${cols}">${cuerpo}</td></tr>`;
  }

  _pedidosPropios() {
    const { pedidos } = this._cache;
    const id = this.getAttribute('pedido-id');
    if (id) return pedidos.filter((p) => p.id === `PED-${id}` || p.id === `#${id}` || p.id === id);
    return this._usuarioId ? pedidos.filter((p) => p.userId === this._usuarioId) : [];
  }

  _filasPropias(lista) {
    if (!lista.length) return `<tr><td colspan="7" class="vacio">${this._usuarioId ? (this._q ? 'Ningún pedido coincide.' : 'Aún no tienes pedidos.') : 'Inicia sesión para ver tus pedidos.'}</td></tr>`;
    return lista.map((p) => `<tr class="${this._abiertos.has(p.id) ? 'abierta' : ''}"><td class="id"><button type="button" class="abrir" data-abrir="${esc(p.id)}" aria-expanded="${this._abiertos.has(p.id)}" aria-label="Ver productos de ${esc(p.id)}">›</button>${this._resaltar(p.id)}</td><td class="largo">${this._resaltar(p.prenda)}</td><td>${this._badge(p.estado)}</td><td>${this._resaltar(p.fecha)}</td><td>${this._chipCampana(p)}</td><td><span class="moneda">${this._resaltar(normalizarMoneda(p.moneda))}</span></td><td class="num total">${dinero(p.total, p.moneda)}</td></tr>${this._filaDetalle(p, 7)}`).join('');
  }

  _vistaPedido() {
    const sub = this._usuarioId ? `Pedidos de ${this._usuarioId}` : 'Sin sesión: inicia sesión para ver tus pedidos';
    return `
      <header><div><p class="eyebrow">Datos B</p><h2>Mis pedidos</h2><div class="sub">${esc(sub)}</div>${this._avisoCampana()}</div><span class="badge">DATOS B</span></header>
      ${this._cartel()}
      ${this._buscador('Busca por pedido, producto, estado, campaña…')}
      <div class="card"><div class="card-cab"><h3>Tus pedidos</h3><span class="cuenta" data-cuenta></span></div>
        <div class="tabla"><table>
          <thead><tr><th>ID</th><th>Prenda</th><th>Estado</th><th>Fecha</th><th>Campaña</th><th>Moneda</th><th class="num">Total</th></tr></thead>
          <tbody data-filas></tbody>
        </table></div></div>`;
  }

  _reparto(pedidos) {
    const n = {};
    // Se agrupa por tipo (p. ej. «Black Friday» y «Black Friday UCJC» cuentan juntos).
    pedidos.forEach((p) => {
      const tipo = Object.keys(CAMPANAS).find((k) => String(campanaDe(p).codigo || '').startsWith(k)) || 'normal';
      (n[tipo] ||= { tipo, total: 0 }).total++;
    });
    const max = Math.max(1, ...Object.values(n).map((x) => x.total));
    return Object.values(n).sort((a, b) => b.total - a.total)
      .map(({ tipo, total }) => `<div class="barra"><span class="campana ${CAMPANAS[tipo].clase}">${esc(CAMPANAS[tipo].etiqueta)}</span><i><em style="width:${(total / max) * 100}%"></em></i><b>${total}</b></div>`).join('')
      || '<p class="vacio">Sin pedidos.</p>';
  }

  /** Con sesión iniciada, el panel enseña arriba los pedidos de esa persona (lo que hace Datos A, y más). */
  _misPedidosResumen(pedidos, usuarios) {
    if (!this._usuarioId) return '';
    const mios = pedidos.filter((p) => p.userId === this._usuarioId);
    const nombre = usuarios.find((u) => u.id === this._usuarioId)?.nombre || this._usuarioId;
    return `<div class="card mios"><div class="card-cab"><h3>Mis pedidos · ${esc(nombre)}</h3><span class="cuenta">${mios.length} pedido${mios.length === 1 ? '' : 's'}</span></div>
      ${mios.length ? `<div class="mios-lista">${mios.slice(0, 4).map((p) => `<div class="mio"><b>${esc(p.id)}</b><span>${esc(p.prenda)}</span>${this._badge(p.estado)}<strong>${dinero(p.total, p.moneda)}</strong></div>`).join('')}</div>` : '<p class="vacio">Aún no hay pedidos confirmados para este usuario.</p>'}
    </div>`;
  }

  _vistaAdmin() {
    const { pedidos, usuarios, roles, sesiones } = this._cache;
    const ingresos = ingresosPorMoneda(pedidos);
    const enCampana = pedidos.filter((p) => !String(campanaDe(p).codigo || '').startsWith('normal')).length;
    const entregados = pedidos.filter((p) => norm(p.estado) === 'entregado').length;
    return `
      <header>
        <div><p class="eyebrow">Datos B · IndexedDB</p><h2>Panel de datos</h2><div class="sub">Pedidos, campañas, usuarios y sesiones de la tienda</div>${this._avisoCampana()}</div>
        <span class="badge">DATOS B</span>
      </header>
      ${this._cartel()}
      ${this._misPedidosResumen(pedidos, usuarios)}
      <section class="kpis">
        <div class="kpi"><span>Pedidos</span><b>${pedidos.length}</b><small>${entregados} entregados</small></div>
        <div class="kpi"><span>Ingresos</span><b class="multi">${ingresos}</b></div>
        <div class="kpi"><span>En campaña</span><b>${enCampana}</b><small>${pedidos.length ? Math.round((enCampana / pedidos.length) * 100) : 0} % del total</small></div>
        <div class="kpi"><span>Usuarios</span><b>${usuarios.length}</b><small>${sesiones.length} sesiones</small></div>
      </section>
      ${this._buscador('Busca pedido, prenda, cliente, estado, campaña, moneda…')}
      <div class="card">
        <div class="card-cab"><h3>Pedidos</h3><span class="cuenta" data-cuenta></span></div>
        <div class="tabla"><table>
          <thead><tr><th>ID</th><th>Prenda</th><th>Estado</th><th>Cliente</th><th>Fecha</th><th>Campaña</th><th class="num">Desc. empleado</th><th>Moneda</th><th class="num">Total</th></tr></thead>
          <tbody data-filas></tbody>
        </table></div>
      </div>
      <div class="grid2">
        <div class="card"><div class="card-cab"><h3>Pedidos por campaña</h3></div><div class="barras">${this._reparto(pedidos)}</div></div>
        <div class="card">
          <div class="card-cab"><h3>Clientes</h3><span class="cuenta">recibidos de Identidad</span></div>
          <div class="tabla"><table><thead><tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Rol</th></tr></thead>
          <tbody data-usuarios></tbody></table></div>
          <p class="nota">Los correos se muestran ocultos en el panel.</p>
        </div>
      </div>
      <div class="grid2">
        <div class="card">
          <div class="card-cab"><h3>Roles y permisos</h3></div>
          <div class="tabla"><table><thead><tr><th>Rol</th><th>Permisos</th></tr></thead>
          <tbody>${roles.map((r) => `<tr><td><span class="rol">${esc(r.nombre)}</span></td><td class="largo">${esc((r.permisos || []).join(', '))}</td></tr>`).join('') || '<tr><td colspan="2" class="vacio">Sin roles.</td></tr>'}</tbody></table></div>
        </div>
        <div class="card">
          <div class="card-cab"><h3>Últimas sesiones</h3></div>
          <div class="tabla"><table><thead><tr><th>#</th><th>Inicio</th><th>Modo</th></tr></thead>
          <tbody>${sesiones.slice(-5).reverse().map((x) => `<tr><td class="id">${x.id}</td><td>${esc(new Date(x.inicio).toLocaleString('es-ES'))}</td><td>${esc(x.modo)}</td></tr>`).join('')}</tbody></table></div>
        </div>
      </div>
      <div class="acciones">
        <button type="button" data-accion="demo">Simular pedido de Compra</button>
        <button type="button" class="sec" data-accion="reset">Restaurar datos de ejemplo</button>
      </div>`;
  }
}

if (!customElements.get('ucjc-pedidos')) customElements.define('ucjc-pedidos', UcjcDatos);

export default { nombre: 'datos', version: '0.6.0' };
