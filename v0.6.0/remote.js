function e() {
	return new Promise((e, t) => {
		let n = indexedDB.open("ucjc-datos-alt2", 1);
		n.onupgradeneeded = () => {
			let e = n.result;
			e.objectStoreNames.contains("pedidos") || e.createObjectStore("pedidos", { keyPath: "id" }).createIndex("userId", "userId"), e.objectStoreNames.contains("usuarios") || e.createObjectStore("usuarios", { keyPath: "id" }), e.objectStoreNames.contains("roles") || e.createObjectStore("roles", { keyPath: "nombre" }), e.objectStoreNames.contains("sesiones") || e.createObjectStore("sesiones", {
				keyPath: "id",
				autoIncrement: !0
			});
		}, n.onsuccess = () => e(n.result), n.onerror = () => t(n.error);
	});
}
async function t(t, n, r) {
	let i = await e();
	return new Promise((e, a) => {
		let o = i.transaction(t, n), s = r(o.objectStore(t));
		o.oncomplete = () => e(s && "result" in s ? s.result : void 0), o.onerror = () => a(o.error);
	});
}
var n = {
	todos: (e) => t(e, "readonly", (e) => e.getAll()),
	guardar: (e, n) => t(e, "readwrite", (e) => e.put(n)),
	borrarTodo: (e) => t(e, "readwrite", (e) => e.clear()),
	async pedidosGuardados(e) {
		let t = await this.todos("pedidos");
		return e == null ? t : t.filter((t) => t.userId === e);
	},
	sesionesGuardadas: () => n.todos("sesiones"),
	async guardarPedido(e) {
		let t = {
			descuentoEmpleado: 0,
			...e
		};
		return await this.guardar("pedidos", t), t;
	}
};
async function r() {
	if (!(await n.todos("pedidos")).length) {
		for (let e of [
			{
				id: "PED-123",
				userId: "u1",
				prenda: "Camiseta UCJC",
				estado: "en reparto",
				total: 19.9,
				fecha: "2026-10-12",
				descuentoEmpleado: 0,
				lineas: [{
					productoId: "prod-101",
					nombre: "Camiseta Técnica UCJC",
					precio: 19.9,
					cantidad: 1
				}]
			},
			{
				id: "PED-124",
				userId: "u2",
				prenda: "Sudadera UCJC",
				estado: "pagado",
				moneda: "USD",
				total: 39.5,
				fecha: "2026-10-14",
				descuentoEmpleado: 10,
				lineas: [{
					productoId: "prod-102",
					nombre: "Sudadera con capucha",
					precio: 39.5,
					cantidad: 1
				}]
			},
			{
				id: "PED-125",
				userId: "u1",
				prenda: "Gorra UCJC",
				estado: "entregado",
				total: 12,
				fecha: "2026-10-20",
				descuentoEmpleado: 0,
				lineas: [{
					productoId: "prod-109",
					nombre: "Gorra bordada",
					precio: 12,
					cantidad: 1
				}]
			},
			{
				id: "PED-126",
				userId: "u3",
				prenda: "Mochila UCJC",
				estado: "preparando",
				moneda: "GBP",
				total: 34,
				fecha: "2026-10-28",
				descuentoEmpleado: 15,
				lineas: [{
					productoId: "prod-105",
					nombre: "Mochila UCJC",
					precio: 29.5,
					cantidad: 1
				}, {
					productoId: "prod-106",
					nombre: "Cuaderno A4",
					precio: 4.5,
					cantidad: 1
				}]
			},
			{
				id: "PED-127",
				userId: "u1",
				prenda: "Sudadera con capucha",
				estado: "pagado",
				total: 19.98,
				fecha: "2026-11-27",
				descuentoEmpleado: 0,
				campana: {
					codigo: "black-friday-2026",
					etiqueta: "Black Friday"
				},
				lineas: [{
					productoId: "prod-102",
					nombre: "Sudadera con capucha",
					precio: 19.98,
					cantidad: 1
				}]
			},
			{
				id: "PED-128",
				userId: "u3",
				prenda: "Taza de graduación",
				estado: "entregado",
				total: 9.95,
				fecha: "2026-02-14",
				descuentoEmpleado: 0,
				lineas: [{
					productoId: "prod-107",
					nombre: "Taza de graduación",
					precio: 9.95,
					cantidad: 1
				}]
			},
			{
				id: "PED-129",
				userId: "u2",
				prenda: "Bufanda de punto",
				estado: "entregado",
				moneda: "USD",
				total: 16,
				fecha: "2025-12-20",
				descuentoEmpleado: 10,
				lineas: [{
					productoId: "prod-113",
					nombre: "Bufanda de punto",
					precio: 16,
					cantidad: 1
				}]
			}
		]) await n.guardar("pedidos", e);
		await n.guardar("usuarios", {
			id: "u1",
			nombre: "Ana Ruiz",
			email: "ana@ucjc.edu",
			rol: "cliente"
		}), await n.guardar("usuarios", {
			id: "u2",
			nombre: "Luis Pérez",
			email: "luis@ucjc.edu",
			rol: "empleado"
		}), await n.guardar("usuarios", {
			id: "u3",
			nombre: "Marta Gil",
			email: "marta@ucjc.edu",
			rol: "cliente"
		}), await n.guardar("roles", {
			nombre: "cliente",
			permisos: ["ver-pedidos-propios"]
		}), await n.guardar("roles", {
			nombre: "empleado",
			permisos: ["ver-pedidos-propios", "descuento"]
		}), await n.guardar("roles", {
			nombre: "admin",
			permisos: ["*"]
		});
	}
}
var i = [
	"EUR",
	"USD",
	"GBP"
], a = (e) => {
	let t = String(e ?? "").trim().toUpperCase();
	return i.includes(t) ? t : "EUR";
}, o = (e, t) => Number(e || 0).toLocaleString("es-ES", {
	style: "currency",
	currency: a(t)
}), s = (e) => {
	let t = {};
	e.forEach((e) => {
		let n = a(e.moneda);
		t[n] = (t[n] || 0) + Number(e.total || 0);
	});
	let n = Object.keys(t);
	return n.length ? n.map((e) => o(t[e], e)).join("<br>") : o(0, "EUR");
};
function c(e) {
	let t = 1 + (4 - new Date(Date.UTC(e, 10, 1)).getUTCDay() + 7) % 7 + 21 + 1, n = Date.UTC(e, 10, t);
	return [n, n + 2592e5];
}
var l = {
	"black-friday": {
		etiqueta: "Black Friday",
		clase: "c-bf"
	},
	"san-valentin": {
		etiqueta: "San Valentín",
		clase: "c-sv"
	},
	navidad: {
		etiqueta: "Navidad",
		clase: "c-nav"
	},
	rebajas: {
		etiqueta: "Rebajas de enero",
		clase: "c-reb"
	},
	"vuelta-campus": {
		etiqueta: "Vuelta al campus",
		clase: "c-vc"
	},
	normal: {
		etiqueta: "Normal",
		clase: "c-normal"
	}
};
function u(e) {
	let t = Date.parse(String(e || "").slice(0, 10) + "T00:00:00Z");
	if (Number.isNaN(t)) return {
		codigo: "normal",
		etiqueta: "Normal"
	};
	let n = new Date(t), r = n.getUTCFullYear(), i = n.getUTCMonth() + 1, a = n.getUTCDate(), [o, s] = c(r);
	return ((e) => ({
		codigo: e === "normal" ? "normal" : `${e}-${r}`,
		etiqueta: l[e].etiqueta
	}))(t >= o && t <= s ? "black-friday" : i === 2 && a >= 7 && a <= 14 ? "san-valentin" : i === 12 && a >= 1 || i === 1 && a <= 6 ? "navidad" : i === 1 ? "rebajas" : i === 9 ? "vuelta-campus" : "normal");
}
var d = (e) => e && e.campana && e.campana.etiqueta ? e.campana : u(e && e.fecha), f = (e) => (l[Object.keys(l).find((t) => String(e.codigo || "").startsWith(t))] || l.normal).clase, p = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), m = {
	ink: "var(--ucjc-ink, #1a242c)",
	muted: "var(--ucjc-muted, #5a6a76)",
	fog: "var(--ucjc-fog, #f3f6f4)",
	mist: "var(--ucjc-mist, #e6ece8)",
	panel: "var(--ucjc-panel, #fbfcfb)",
	brand: "var(--ucjc-brand, #0b3d4a)",
	bright: "var(--ucjc-brand-bright, #146b7a)",
	leaf: "var(--ucjc-leaf, #2f6f4e)",
	warn: "var(--ucjc-warn, #8a3a3a)",
	sans: "var(--ucjc-font-sans, \"Segoe UI\", sans-serif)",
	display: "var(--ucjc-font-display, Georgia, serif)",
	radius: "var(--ucjc-radius, 6px)",
	space: "var(--ucjc-space, 0.75rem)",
	spaceLg: "var(--ucjc-space-lg, 1.25rem)",
	ease: "var(--ucjc-ease, cubic-bezier(.2, .8, .2, 1))"
};
m.edge = `var(--ucjc-edge, color-mix(in srgb, ${m.brand} 14%, transparent))`;
var h = (e, t) => `color-mix(in srgb, ${e} ${t}%, transparent)`, g = (e, t, n) => `color-mix(in srgb, ${e} ${t}%, ${n})`, _ = (e) => `calc(${m.space} * ${e})`, v = (e) => `background:${g(e, 14, m.panel)};color:${g(e, 85, m.ink)};border:1px solid ${h(e, 28)}`, y = `
  :host { display:block; width:100%; min-width:0; contain:inline-size; font-family:${m.sans}; color:${m.ink}; }
  * { box-sizing:border-box; }
  [hidden] { display:none; }
  .wrap { container-type:inline-size; container-name:datos; background:${m.fog}; border:1px solid ${m.edge}; border-radius:calc(${m.radius} * 2); padding:${m.spaceLg}; }
  header { display:flex; align-items:flex-start; justify-content:space-between; gap:${m.space}; flex-wrap:wrap; margin-bottom:${m.spaceLg}; }
  .eyebrow { margin:0 0 4px; font-size:.68rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:${m.bright}; }
  h2 { margin:0; font-family:${m.display}; font-weight:800; font-size:1.9rem; line-height:1; letter-spacing:-.02em; color:${m.brand}; }
  .sub { color:${m.muted}; font-size:.82rem; margin-top:${_(.4)}; }
  .badge { background:${m.brand}; color:${m.panel}; border-radius:${m.radius}; padding:${_(.35)} ${_(.8)}; font-size:.7rem; font-weight:700; letter-spacing:.08em; }
  .camp-activa { display:inline-flex; align-items:center; gap:${_(.5)}; margin-top:${_(.6)}; font-size:.8rem; color:${m.muted}; }
  .camp-activa i { width:7px; height:7px; border-radius:50%; background:${m.warn}; box-shadow:0 0 0 4px ${h(m.warn, 18)}; }
  .kpis { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:${m.space}; margin-bottom:${m.space}; }
  .kpi { background:${m.panel}; border:1px solid ${m.edge}; border-radius:${m.radius}; padding:${_(1.1)} ${_(1.3)}; position:relative; overflow:hidden; }
  .kpi::after { content:""; position:absolute; left:0; top:0; bottom:0; width:3px; background:${m.bright}; }
  .kpi span { color:${m.muted}; font-size:.68rem; font-weight:700; text-transform:uppercase; letter-spacing:.1em; }
  .kpi b { display:block; margin-top:${_(.4)}; font-family:${m.display}; font-weight:700; font-size:2rem; line-height:1.05; color:${m.brand}; font-variant-numeric:tabular-nums lining-nums; }
  .kpi b.multi { font-size:1.05rem; line-height:1.45; }
  .kpi small { display:block; margin-top:2px; color:${m.muted}; font-size:.74rem; }
  .card { background:${m.panel}; border:1px solid ${m.edge}; border-radius:${m.radius}; padding:${m.spaceLg}; margin-bottom:${m.space}; min-width:0; }
  .card-cab { display:flex; justify-content:space-between; align-items:baseline; gap:${m.space}; margin-bottom:${m.space}; flex-wrap:wrap; }
  .card h3 { margin:0; font-family:${m.display}; font-weight:700; font-size:1.15rem; color:${m.brand}; }
  .cuenta { font-size:.76rem; color:${m.muted}; }
  .tabla { overflow-x:auto; }
  table { width:100%; border-collapse:collapse; font-size:.86rem; }
  th { text-align:left; color:${m.muted}; font-weight:700; font-size:.66rem; text-transform:uppercase; letter-spacing:.1em; padding:${_(.6)} ${_(.7)}; border-bottom:1px solid ${m.edge}; white-space:nowrap; }
  td { padding:${_(.75)} ${_(.7)}; border-bottom:1px solid ${m.mist}; white-space:nowrap; }
  td.largo { white-space:normal; min-width:140px; }
  tbody tr { transition:background .2s ${m.ease}; }
  tbody tr:hover { background:${g(m.bright, 5, m.panel)}; }
  tr:last-child td { border-bottom:none; }
  .id { font-weight:700; color:${m.brand}; font-variant-numeric:tabular-nums; }
  .num { text-align:right; font-variant-numeric:tabular-nums lining-nums; }
  .total { font-weight:700; }
  .vacio { color:${m.muted}; padding:${m.spaceLg} ${_(.3)}; text-align:center; font-style:italic; }
  mark { background:${h(m.bright, 22)}; color:inherit; border-radius:3px; padding:0 1px; }
  .estado, .campana, .moneda, .rol { display:inline-block; padding:2px ${_(.6)}; border-radius:${m.radius}; font-size:.72rem; font-weight:600; white-space:nowrap; }
  .e-pagado { ${v(m.bright)} } .e-preparando { ${v(m.warn)} } .e-en-reparto { ${v(m.brand)} } .e-entregado { ${v(m.leaf)} } .e-otro { ${v(m.muted)} }
  .c-bf { background:${m.ink}; color:${m.panel}; border:1px solid ${m.ink}; } .c-sv { ${v(m.warn)} } .c-nav { ${v(m.leaf)} }
  .c-reb { ${v(m.bright)} } .c-vc { ${v(m.brand)} } .c-normal { ${v(m.muted)} }
  .moneda, .rol { ${v(m.brand)} }
  .buscador { display:flex; gap:${_(.6)}; flex-wrap:wrap; align-items:center; margin-bottom:${m.space}; }
  .caja-busqueda { flex:1 1 260px; display:flex; align-items:center; gap:${_(.6)}; background:${m.panel}; border:1px solid ${m.edge}; border-radius:${m.radius}; padding:0 ${_(.5)} 0 ${m.space}; color:${m.muted}; transition:border-color .2s, box-shadow .2s; }
  .caja-busqueda:focus-within { border-color:${m.bright}; box-shadow:0 0 0 4px ${h(m.bright, 14)}; }
  .caja-busqueda input { flex:1; min-width:0; border:0; outline:0; background:none; font:inherit; font-size:.9rem; padding:${_(.85)} 0; color:${m.ink}; }
  .caja-busqueda button { padding:${_(.3)} ${_(.6)}; }
  .filtros { display:flex; gap:4px; flex-wrap:wrap; }
  .filtro { background:${m.panel}; color:${m.muted}; border:1px solid ${m.edge}; }
  .filtro[aria-pressed="true"] { background:${m.brand}; color:${m.panel}; border-color:${m.brand}; }
  select { font:inherit; font-size:.82rem; color:${m.ink}; background:${m.panel}; border:1px solid ${m.edge}; border-radius:${m.radius}; padding:${_(.65)} ${_(.8)}; }
  .barras { display:flex; flex-direction:column; gap:${_(.6)}; }
  .barra { display:grid; grid-template-columns:140px 1fr 32px; align-items:center; gap:${m.space}; font-size:.82rem; }
  .barra i { display:block; height:8px; border-radius:${m.radius}; background:${m.mist}; overflow:hidden; }
  .barra i em { display:block; height:100%; border-radius:${m.radius}; background:${m.bright}; transition:width .8s ${m.ease}; }
  .barra b { text-align:right; font-variant-numeric:tabular-nums; }
  .acciones { display:flex; gap:${_(.6)}; flex-wrap:wrap; margin-top:${m.space}; }
  button { font:inherit; font-size:.82rem; font-weight:600; border:1px solid ${m.brand}; border-radius:${m.radius}; padding:${_(.65)} ${_(1.1)}; cursor:pointer; background:${m.brand}; color:${m.panel}; transition:background .2s, border-color .2s, color .2s; }
  button:hover { background:${m.bright}; border-color:${m.bright}; }
  button.sec { background:${m.panel}; color:${m.brand}; border-color:${m.edge}; }
  button.sec:hover { border-color:${m.bright}; }
  .filtro:hover { color:${m.brand}; background:${m.fog}; border-color:${m.bright}; }
  button:focus-visible, input:focus-visible, select:focus-visible { outline:2px solid ${m.bright}; outline-offset:2px; }
  .grid2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:${m.space}; }
  .nota { margin:${_(.6)} 0 0; font-size:.72rem; color:${m.muted}; }
  .abrir { width:22px; height:22px; padding:0; margin-right:${_(.4)}; border-radius:${m.radius}; background:${m.panel}; color:${m.brand}; border:1px solid ${m.edge}; font-size:1rem; line-height:1; transition:transform .25s ${m.ease}, background .2s; vertical-align:middle; }
  .abrir:hover { background:${m.fog}; }
  tr.abierta .abrir { transform:rotate(90deg); background:${m.brand}; color:${m.panel}; border-color:${m.brand}; }
  tr.abierta td { border-bottom-color:transparent; background:${g(m.bright, 5, m.panel)}; }
  tr.detalle td { background:${g(m.bright, 5, m.panel)}; padding:0 ${_(.7)} ${m.space} ${_(2.6)}; white-space:normal; }
  table.lineas { font-size:.8rem; background:${m.panel}; border:1px solid ${m.edge}; border-radius:${m.radius}; }
  table.lineas th { padding:${_(.45)} ${_(.7)}; } table.lineas td { padding:${_(.45)} ${_(.7)}; background:${m.panel}; }
  .cartel { display:flex; justify-content:space-between; align-items:center; gap:${m.space}; flex-wrap:wrap; margin-bottom:${m.space}; padding:${m.spaceLg}; border-radius:${m.radius}; background:${m.ink}; color:${m.panel}; position:relative; overflow:hidden; }
  .cartel::after { content:""; position:absolute; inset:auto -10% -60% 40%; height:140%; background:radial-gradient(closest-side, ${h(m.bright, 45)}, transparent); pointer-events:none; }
  .cartel > * { position:relative; z-index:1; }
  .cartel p { margin:0; }
  .cartel-eti { font-size:.66rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:${g(m.bright, 50, m.panel)}; }
  .cartel-tit { font-family:${m.display}; font-weight:800; font-size:1.8rem; line-height:1.1; letter-spacing:-.02em; }
  .cartel-sub { font-size:.8rem; color:${h(m.panel, 75)}; margin-top:2px; }
  button.claro { background:transparent; color:${m.panel}; border-color:${h(m.panel, 40)}; }
  button.claro:hover { background:${m.panel}; color:${m.ink}; border-color:${m.panel}; }
  .mios { border-left:3px solid ${m.leaf}; }
  .mios-lista { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:${_(.6)}; }
  .mio { display:grid; grid-template-columns:auto 1fr; gap:2px ${_(.6)}; align-items:center; padding:${_(.7)}; border:1px solid ${m.edge}; border-radius:${m.radius}; font-size:.8rem; background:${m.fog}; }
  .mio b { color:${m.brand}; } .mio span:not(.estado) { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .mio strong { text-align:right; }
  @container datos (max-width:760px) {
    .kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .grid2 { grid-template-columns:1fr; }
    .barra { grid-template-columns:110px 1fr 28px; }
  }
  @container datos (max-width:420px) { .kpis { grid-template-columns:1fr; } h2 { font-size:1.5rem; } }
`, b = (e) => {
	let [t, n] = String(e || "").split("@");
	return n ? `${t.slice(0, 1)}***@${n}` : e ? "***" : "—";
}, x = (e) => String(e ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""), S = [
	"pagado",
	"preparando",
	"en reparto",
	"entregado"
], C = class extends HTMLElement {
	static get observedAttributes() {
		return ["modo", "pedido-id"];
	}
	constructor() {
		super(), this.attachShadow({ mode: "open" }), this._usuarioId = null, this._onPedido = (e) => this._recibirPedido(e.detail), this._onSesion = (e) => this._recibirSesion(e.detail), this._campana = null, this._onCampana = (e) => this._recibirCampana(e.detail), this._onMoneda = (e) => {
			this._monedaCatalogo = a(e.detail?.moneda), this.render();
		}, this._monedaCatalogo = null, this._cartelOculto = !1, this._abiertos = /* @__PURE__ */ new Set(), this._q = "", this._estado = "todos", this._camp = "todas", this._cache = null;
	}
	connectedCallback() {
		window.ucjcCampus?.version !== "1" && console.warn("[datos] sin campus: se usan los valores de reserva");
		let e = (e, t) => window.ucjcCampus?.version === "1" ? window.ucjcCampus.escuchar(e, t) : (window.addEventListener(e, t), () => window.removeEventListener(e, t));
		this._bajas = [
			e("ucjc:compra:pedido-confirmado@1", this._onPedido),
			e("ucjc:identidad:sesion-cambiada@1", this._onSesion),
			e("ucjc:descubrimiento:campana-cambiada@1", this._onCampana),
			e("ucjc:compra:pedido-confirmado@2", this._onPedido),
			e("ucjc:descubrimiento:moneda-cambiada@1", this._onMoneda)
		], this._iniciar();
	}
	disconnectedCallback() {
		(this._bajas || []).forEach((e) => e()), this._bajas = [];
	}
	_recibirCampana(e = {}) {
		this._campana = e.activa && e.etiqueta ? {
			codigo: String(e.codigo || ""),
			etiqueta: String(e.etiqueta)
		} : null, this._cartelOculto = !1, this.render();
	}
	attributeChangedCallback() {
		this.isConnected && this.render();
	}
	async _iniciar() {
		await r(), await n.guardar("sesiones", {
			inicio: (/* @__PURE__ */ new Date()).toISOString(),
			modo: this.getAttribute("modo") || "admin"
		}), this.render();
	}
	async _recibirPedido(e = {}) {
		if (!e.pedidoId) return;
		let t = Array.isArray(e.lineas) ? e.lineas : [], r = t[0] ? t[0].nombre + (t.length > 1 ? ` y ${t.length - 1} más` : "") : "—", i = (e.creadoEn || (/* @__PURE__ */ new Date()).toISOString()).slice(0, 10), o = (await n.todos("pedidos")).find((t) => t.id === e.pedidoId), s = typeof e.campaña == "string" && e.campaña ? {
			codigo: e.campaña,
			etiqueta: (l[Object.keys(l).find((t) => e.campaña.startsWith(t))] || { etiqueta: e.campaña }).etiqueta
		} : null;
		await n.guardarPedido({
			estado: "pagado",
			...o,
			fecha: i,
			campana: s || o?.campana || this._campana || u(i),
			id: e.pedidoId,
			total: e.total ?? o?.total ?? 0,
			moneda: e.moneda ? a(e.moneda) : o?.moneda || "EUR",
			userId: e.usuarioId ?? o?.userId ?? this._usuarioId ?? null,
			prenda: r,
			lineas: t.length ? t : o?.lineas || []
		}), this.render();
	}
	async _recibirSesion(e = {}) {
		e.autenticado ? (this._usuarioId = e.usuario?.id ?? null, e.usuario?.id && await n.guardar("usuarios", {
			id: e.usuario.id,
			nombre: e.usuario.nombre || e.usuario.id,
			email: e.usuario.email || "",
			rol: "cliente"
		}), this.render()) : (this._usuarioId = null, this.render());
	}
	async render() {
		let e = this.getAttribute("modo") || "admin", [t, r, i, a] = await Promise.all([
			n.todos("pedidos"),
			n.todos("usuarios"),
			n.todos("roles"),
			n.todos("sesiones")
		]);
		t.sort((e, t) => String(t.fecha).localeCompare(String(e.fecha))), this._cache = {
			pedidos: t,
			usuarios: r,
			roles: i,
			sesiones: a,
			modo: e
		};
		let o = e === "admin" ? this._vistaAdmin() : this._vistaPedido(), s = this.shadowRoot.activeElement?.matches?.("[data-buscar]");
		if (this.shadowRoot.innerHTML = `<style>${y}</style><div class="wrap">${o}</div>`, this._enlazar(), this._pintarResultados(), s) {
			let e = this.shadowRoot.querySelector("[data-buscar]");
			e.focus(), e.setSelectionRange(e.value.length, e.value.length);
		}
	}
	_enlazar() {
		let e = this.shadowRoot;
		e.querySelectorAll("[data-accion]").forEach((e) => e.addEventListener("click", () => this._accion(e.dataset.accion)));
		let t = e.querySelector("[data-buscar]");
		t?.addEventListener("input", () => {
			this._q = t.value, this._pintarResultados();
		}), t?.addEventListener("keydown", (e) => {
			e.key === "Escape" && (t.value = "", this._q = "", this._pintarResultados());
		}), e.querySelector("[data-limpiar]")?.addEventListener("click", () => {
			t.value = "", this._q = "", this._pintarResultados(), t.focus();
		}), e.querySelectorAll("[data-estado]").forEach((t) => t.addEventListener("click", () => {
			this._estado = t.dataset.estado, e.querySelectorAll("[data-estado]").forEach((e) => e.setAttribute("aria-pressed", String(e === t))), this._pintarResultados();
		})), e.querySelector("[data-campana]")?.addEventListener("change", (e) => {
			this._camp = e.target.value, this._pintarResultados();
		}), e.querySelector("[data-ocultar-cartel]")?.addEventListener("click", () => {
			this._cartelOculto = !0, this.render();
		}), e.addEventListener("click", (e) => {
			let t = e.target.closest?.("[data-abrir]");
			if (!t) return;
			let n = t.dataset.abrir;
			this._abiertos.has(n) ? this._abiertos.delete(n) : this._abiertos.add(n), this._pintarResultados();
		});
	}
	filtrarPedidos(e, t) {
		let n = x(this._q).trim(), r = (e) => t.find((t) => t.id === e)?.nombre ?? "";
		return e.filter((e) => {
			if (this._estado !== "todos" && x(e.estado) !== x(this._estado)) return !1;
			let t = d(e), i = Object.keys(l).find((e) => String(t.codigo || "").startsWith(e)) || "normal";
			if (this._camp !== "todas" && i !== this._camp) return !1;
			if (!n) return !0;
			let o = x([
				e.id,
				e.prenda,
				r(e.userId),
				e.userId,
				e.estado,
				t.etiqueta,
				a(e.moneda),
				e.fecha,
				e.total,
				...(e.lineas || []).map((e) => e.nombre)
			].join(" "));
			return n.split(/\s+/).every((e) => o.includes(e));
		});
	}
	_resaltar(e) {
		let t = p(e), n = this._q.trim();
		if (!n) return t;
		let r = t;
		return n.split(/\s+/).filter(Boolean).forEach((e) => {
			let t = RegExp(`(${e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
			r = r.replace(t, "<mark>$1</mark>");
		}), r;
	}
	_pintarResultados() {
		if (!this._cache) return;
		let { pedidos: e, usuarios: t, modo: n } = this._cache, r = this.shadowRoot, i = n === "admin" ? e : this._pedidosPropios(), a = this.filtrarPedidos(i, t), o = r.querySelector("[data-filas]");
		o && (o.innerHTML = n === "admin" ? this._filasPedidos(a, t) : this._filasPropias(a));
		let s = r.querySelector("[data-cuenta]");
		s && (s.textContent = this._q || this._estado !== "todos" || this._camp !== "todas" ? `${a.length} de ${i.length} pedidos` : `${i.length} pedidos`);
		let c = r.querySelector("[data-limpiar]");
		c && (c.hidden = !this._q);
		let l = r.querySelector("[data-usuarios]");
		if (l) {
			let e = x(this._q).trim();
			l.innerHTML = t.filter((t) => !e || e.split(/\s+/).every((e) => x(`${t.id} ${t.nombre} ${t.rol}`).includes(e))).map((e) => `<tr><td class="id">${this._resaltar(e.id)}</td><td>${this._resaltar(e.nombre)}</td><td>${p(b(e.email))}</td><td><span class="rol">${this._resaltar(e.rol)}</span></td></tr>`).join("") || "<tr><td colspan=\"4\" class=\"vacio\">Ningún usuario coincide.</td></tr>";
		}
	}
	_buscador(e) {
		let t = Object.entries(l).map(([e, t]) => `<option value="${e}" ${this._camp === e ? "selected" : ""}>${p(t.etiqueta)}</option>`).join("");
		return `
      <div class="buscador" role="search">
        <label class="caja-busqueda">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" data-buscar placeholder="${e}" aria-label="Buscar pedidos" value="${p(this._q)}">
        </label>
        <div class="filtros" role="group" aria-label="Estado">
          ${["todos", ...S].map((e) => `<button type="button" class="filtro" data-estado="${e}" aria-pressed="${this._estado === e}">${e === "todos" ? "Todos" : e[0].toUpperCase() + e.slice(1)}</button>`).join("")}
        </div>
        <select data-campana aria-label="Campaña"><option value="todas">Todas las campañas</option>${t}</select>
      </div>`;
	}
	async _accion(e) {
		if (e === "demo") {
			let e = (await n.todos("pedidos")).length + 123;
			await this._recibirPedido({
				pedidoId: `PED-${e}`,
				usuarioId: this._usuarioId || "u-demo",
				creadoEn: (/* @__PURE__ */ new Date()).toISOString(),
				total: +(10 + Math.random() * 50).toFixed(2),
				lineas: [{
					productoId: "prod-101",
					nombre: "Camiseta UCJC",
					precio: 19.99,
					cantidad: 1
				}]
			});
		} else if (e === "reset") {
			for (let e of [
				"pedidos",
				"usuarios",
				"roles",
				"sesiones"
			]) await n.borrarTodo(e);
			await r(), this.render();
		}
	}
	_badge(e) {
		let t = String(e).toLowerCase().replace(/\s+/g, "-");
		return `<span class="estado ${[
			"pagado",
			"preparando",
			"en-reparto",
			"entregado"
		].includes(t) ? `e-${t}` : "e-otro"}">${this._resaltar(e)}</span>`;
	}
	_chipCampana(e) {
		let t = d(e);
		return `<span class="campana ${f(t)}">${this._resaltar(t.etiqueta)}</span>`;
	}
	_avisoCampana() {
		return this._monedaCatalogo ? `<div class="camp-activa">Catálogo en <span class="moneda">${p(this._monedaCatalogo)}</span></div>` : "";
	}
	_cartel() {
		return !this._campana || this._cartelOculto ? "" : `<div class="cartel" role="status">
      <div><p class="cartel-eti">Campaña activa</p><p class="cartel-tit">${p(this._campana.etiqueta)}</p>
      <p class="cartel-sub">Los pedidos que lleguen ahora se guardan con esta campaña.</p></div>
      <button type="button" class="sec claro" data-ocultar-cartel>Ocultar cartel</button></div>`;
	}
	_filasPedidos(e, t) {
		if (!e.length) return `<tr><td colspan="9" class="vacio">${this._q ? `Ningún pedido coincide con «${p(this._q)}».` : "Sin pedidos todavía."}</td></tr>`;
		let n = (e) => t.find((t) => t.id === e)?.nombre ?? "—";
		return e.map((e) => `
      <tr class="${this._abiertos.has(e.id) ? "abierta" : ""}">
        <td class="id"><button type="button" class="abrir" data-abrir="${p(e.id)}" aria-expanded="${this._abiertos.has(e.id)}" aria-label="Ver productos de ${p(e.id)}">›</button>${this._resaltar(e.id)}</td>
        <td class="largo">${this._resaltar(e.prenda)}</td>
        <td>${this._badge(e.estado)}</td>
        <td>${this._resaltar(n(e.userId))}</td>
        <td>${this._resaltar(e.fecha)}</td>
        <td>${this._chipCampana(e)}</td>
        <td class="num">${e.descuentoEmpleado ? p(e.descuentoEmpleado) + " %" : "—"}</td>
        <td><span class="moneda">${this._resaltar(a(e.moneda))}</span></td>
        <td class="num total">${o(e.total, e.moneda)}</td>
      </tr>${this._filaDetalle(e, 9)}`).join("");
	}
	_filaDetalle(e, t) {
		if (!this._abiertos.has(e.id)) return "";
		let n = e.lineas || [];
		return `<tr class="detalle"><td colspan="${t}">${n.length ? `<table class="lineas"><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead><tbody>${n.map((t) => `<tr><td>${this._resaltar(t.nombre)}</td><td class="num">${p(t.cantidad)}</td><td class="num">${o(t.precio, e.moneda)}</td><td class="num">${o((t.precio || 0) * (t.cantidad || 0), e.moneda)}</td></tr>`).join("")}</tbody></table>` : "<p class=\"vacio\">Sin detalle de productos.</p>"}</td></tr>`;
	}
	_pedidosPropios() {
		let { pedidos: e } = this._cache, t = this.getAttribute("pedido-id");
		return t ? e.filter((e) => e.id === `PED-${t}` || e.id === `#${t}` || e.id === t) : this._usuarioId ? e.filter((e) => e.userId === this._usuarioId) : [];
	}
	_filasPropias(e) {
		return e.length ? e.map((e) => `<tr class="${this._abiertos.has(e.id) ? "abierta" : ""}"><td class="id"><button type="button" class="abrir" data-abrir="${p(e.id)}" aria-expanded="${this._abiertos.has(e.id)}" aria-label="Ver productos de ${p(e.id)}">›</button>${this._resaltar(e.id)}</td><td class="largo">${this._resaltar(e.prenda)}</td><td>${this._badge(e.estado)}</td><td>${this._resaltar(e.fecha)}</td><td>${this._chipCampana(e)}</td><td><span class="moneda">${this._resaltar(a(e.moneda))}</span></td><td class="num total">${o(e.total, e.moneda)}</td></tr>${this._filaDetalle(e, 7)}`).join("") : `<tr><td colspan="7" class="vacio">${this._usuarioId ? this._q ? "Ningún pedido coincide." : "Aún no tienes pedidos." : "Inicia sesión para ver tus pedidos."}</td></tr>`;
	}
	_vistaPedido() {
		return `
      <header><div><p class="eyebrow">Datos B</p><h2>Mis pedidos</h2><div class="sub">${p(this._usuarioId ? `Pedidos de ${this._usuarioId}` : "Sin sesión: inicia sesión para ver tus pedidos")}</div>${this._avisoCampana()}</div><span class="badge">DATOS B</span></header>
      ${this._cartel()}
      ${this._buscador("Busca por pedido, producto, estado, campaña…")}
      <div class="card"><div class="card-cab"><h3>Tus pedidos</h3><span class="cuenta" data-cuenta></span></div>
        <div class="tabla"><table>
          <thead><tr><th>ID</th><th>Prenda</th><th>Estado</th><th>Fecha</th><th>Campaña</th><th>Moneda</th><th class="num">Total</th></tr></thead>
          <tbody data-filas></tbody>
        </table></div></div>`;
	}
	_reparto(e) {
		let t = {};
		e.forEach((e) => {
			let n = Object.keys(l).find((t) => String(d(e).codigo || "").startsWith(t)) || "normal";
			(t[n] ||= {
				tipo: n,
				total: 0
			}).total++;
		});
		let n = Math.max(1, ...Object.values(t).map((e) => e.total));
		return Object.values(t).sort((e, t) => t.total - e.total).map(({ tipo: e, total: t }) => `<div class="barra"><span class="campana ${l[e].clase}">${p(l[e].etiqueta)}</span><i><em style="width:${t / n * 100}%"></em></i><b>${t}</b></div>`).join("") || "<p class=\"vacio\">Sin pedidos.</p>";
	}
	_misPedidosResumen(e, t) {
		if (!this._usuarioId) return "";
		let n = e.filter((e) => e.userId === this._usuarioId);
		return `<div class="card mios"><div class="card-cab"><h3>Mis pedidos · ${p(t.find((e) => e.id === this._usuarioId)?.nombre || this._usuarioId)}</h3><span class="cuenta">${n.length} pedido${n.length === 1 ? "" : "s"}</span></div>
      ${n.length ? `<div class="mios-lista">${n.slice(0, 4).map((e) => `<div class="mio"><b>${p(e.id)}</b><span>${p(e.prenda)}</span>${this._badge(e.estado)}<strong>${o(e.total, e.moneda)}</strong></div>`).join("")}</div>` : "<p class=\"vacio\">Aún no hay pedidos confirmados para este usuario.</p>"}
    </div>`;
	}
	_vistaAdmin() {
		let { pedidos: e, usuarios: t, roles: n, sesiones: r } = this._cache, i = s(e), a = e.filter((e) => !String(d(e).codigo || "").startsWith("normal")).length, o = e.filter((e) => x(e.estado) === "entregado").length;
		return `
      <header>
        <div><p class="eyebrow">Datos B · IndexedDB</p><h2>Panel de datos</h2><div class="sub">Pedidos, campañas, usuarios y sesiones de la tienda</div>${this._avisoCampana()}</div>
        <span class="badge">DATOS B</span>
      </header>
      ${this._cartel()}
      ${this._misPedidosResumen(e, t)}
      <section class="kpis">
        <div class="kpi"><span>Pedidos</span><b>${e.length}</b><small>${o} entregados</small></div>
        <div class="kpi"><span>Ingresos</span><b class="multi">${i}</b></div>
        <div class="kpi"><span>En campaña</span><b>${a}</b><small>${e.length ? Math.round(a / e.length * 100) : 0} % del total</small></div>
        <div class="kpi"><span>Usuarios</span><b>${t.length}</b><small>${r.length} sesiones</small></div>
      </section>
      ${this._buscador("Busca pedido, prenda, cliente, estado, campaña, moneda…")}
      <div class="card">
        <div class="card-cab"><h3>Pedidos</h3><span class="cuenta" data-cuenta></span></div>
        <div class="tabla"><table>
          <thead><tr><th>ID</th><th>Prenda</th><th>Estado</th><th>Cliente</th><th>Fecha</th><th>Campaña</th><th class="num">Desc. empleado</th><th>Moneda</th><th class="num">Total</th></tr></thead>
          <tbody data-filas></tbody>
        </table></div>
      </div>
      <div class="grid2">
        <div class="card"><div class="card-cab"><h3>Pedidos por campaña</h3></div><div class="barras">${this._reparto(e)}</div></div>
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
          <tbody>${n.map((e) => `<tr><td><span class="rol">${p(e.nombre)}</span></td><td class="largo">${p((e.permisos || []).join(", "))}</td></tr>`).join("") || "<tr><td colspan=\"2\" class=\"vacio\">Sin roles.</td></tr>"}</tbody></table></div>
        </div>
        <div class="card">
          <div class="card-cab"><h3>Últimas sesiones</h3></div>
          <div class="tabla"><table><thead><tr><th>#</th><th>Inicio</th><th>Modo</th></tr></thead>
          <tbody>${r.slice(-5).reverse().map((e) => `<tr><td class="id">${e.id}</td><td>${p(new Date(e.inicio).toLocaleString("es-ES"))}</td><td>${p(e.modo)}</td></tr>`).join("")}</tbody></table></div>
        </div>
      </div>
      <div class="acciones">
        <button type="button" data-accion="demo">Simular pedido de Compra</button>
        <button type="button" class="sec" data-accion="reset">Restaurar datos de ejemplo</button>
      </div>`;
	}
};
customElements.get("ucjc-pedidos") || customElements.define("ucjc-pedidos", C);
var w = {
	nombre: "datos",
	version: "0.6.0"
};
export { l as CAMPANAS, d as campanaDe, u as campanaDeFecha, n as datos, w as default, a as normalizarMoneda };
