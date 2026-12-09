/**
 * Contratos nuevos (v0.2.16, firmados el 09/12): un test por evento, y más.
 * Datos manda lista-pedidos-cambiada@1 y escucha carrito-cambiado@1, preferencias-cambiadas@1,
 * seleccion-cambiada@1 y checkout-iniciado@1.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EVT, datos, detalleLista, fechaEn, pedidosDeUsuario, textosDe } from './ucjc-datos.js';

const espera = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const mandar = (nombre, detail) => window.dispatchEvent(new CustomEvent(nombre, { detail }));
const ahora = () => new Date().toISOString();
const sesion = (id = 'u1', nombre = 'Ana Ruiz') => ({ autenticado: true, usuario: { id, email: `${id}@ucjc.edu`, nombre }, momento: ahora() });
const cerrar = () => ({ autenticado: false, usuario: null, momento: ahora() });

let el;
let listas;
const oyente = (e) => listas.push(e.detail);

beforeEach(async () => {
  listas = [];
  window.addEventListener(EVT.lista, oyente);
  el = document.createElement('ucjc-pedidos');
  document.body.appendChild(el);
  await espera(150);
});
afterEach(() => {
  window.removeEventListener(EVT.lista, oyente);
  el.remove();
});

const texto = () => el.shadowRoot.textContent.replace(/\s+/g, ' ');

describe('lista-pedidos-cambiada@1 (lo manda Datos)', () => {
  it('al cargar la pieza la anuncia con exactamente los cuatro campos del contrato', () => {
    expect(listas.length).toBeGreaterThan(0);
    const d = listas.at(-1);
    expect(Object.keys(d).sort()).toEqual(['momento', 'totalPedidos', 'ultimoPedidoId', 'usuarioId']);
    expect(Number.isNaN(Date.parse(d.momento))).toBe(false);
  });

  it('al iniciar sesión manda el usuario, cuántos pedidos tiene y cuál es el último', async () => {
    listas = [];
    mandar(EVT.sesion, sesion('u1'));
    await espera();
    const d = listas.at(-1);
    expect(d.usuarioId).toBe('u1');
    expect(d.totalPedidos).toBe(3); // PED-123, PED-125 y PED-127 de los datos de ejemplo
    expect(d.ultimoPedidoId).toBe('PED-127');
  });

  it('al cerrar sesión manda la lista vacía y «Mis pedidos» queda vacío en pantalla', async () => {
    mandar(EVT.sesion, sesion('u1'));
    await espera();
    expect(el.shadowRoot.querySelectorAll('[data-mio]').length).toBeGreaterThan(0);
    listas = [];
    mandar(EVT.sesion, cerrar());
    await espera();
    expect(listas.at(-1)).toMatchObject({ usuarioId: null, totalPedidos: 0, ultimoPedidoId: null });
    expect(el.shadowRoot.querySelectorAll('[data-mio]').length).toBe(0);
    expect(el.shadowRoot.querySelector('[data-mis-vacio]')).toBeTruthy();
    expect(texto()).toContain('Sesión cerrada');
  });

  it('en la vista «Mis pedidos» (modo pedido) tampoco queda ningún pedido tras cerrar sesión', async () => {
    el.setAttribute('modo', 'pedido');
    mandar(EVT.sesion, sesion('u1'));
    await espera();
    expect(texto()).toContain('PED-125');
    mandar(EVT.sesion, cerrar());
    await espera();
    expect(texto()).not.toContain('PED-125');
    expect(texto()).toContain('Inicia sesión para ver tus pedidos');
  });

  it('al recibir un pedido confirmado la vuelve a mandar con el nuevo como último', async () => {
    mandar(EVT.sesion, sesion('u-nuevo', 'Nuevo'));
    await espera();
    listas = [];
    mandar(EVT.pedido1, { pedidoId: 'PED-2026-1101', usuarioId: 'u-nuevo', creadoEn: ahora(), total: 19.99, lineas: [{ productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 19.99, cantidad: 1 }] });
    await espera(200);
    expect(listas.at(-1)).toMatchObject({ usuarioId: 'u-nuevo', totalPedidos: 1, ultimoPedidoId: 'PED-2026-1101' });
  });

  it('el botón «Actualizar lista» la vuelve a mandar', async () => {
    mandar(EVT.sesion, sesion('u1'));
    await espera();
    listas = [];
    el.shadowRoot.querySelector('[data-accion="actualizar"]').click();
    await espera();
    expect(listas.length).toBe(1);
    expect(listas[0].usuarioId).toBe('u1');
  });

  it('detalleLista y pedidosDeUsuario ordenan del más reciente al más antiguo', () => {
    const ps = [{ id: 'A', userId: 'x', fecha: '2026-01-01' }, { id: 'B', userId: 'x', fecha: '2026-03-01' }, { id: 'C', userId: 'y', fecha: '2026-05-01' }];
    expect(pedidosDeUsuario(ps, 'x').map((p) => p.id)).toEqual(['B', 'A']);
    expect(detalleLista(ps, 'x')).toMatchObject({ usuarioId: 'x', totalPedidos: 2, ultimoPedidoId: 'B' });
    expect(detalleLista(ps, null)).toMatchObject({ usuarioId: null, totalPedidos: 0, ultimoPedidoId: null });
  });
});

describe('carrito-cambiado@1 (lo escucha Datos)', () => {
  it('muestra «Tienes un carrito sin terminar» con las unidades y lo quita al vaciarse', async () => {
    mandar(EVT.carrito, { lineas: [{ productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 19.99, cantidad: 2 }], totalLineas: 2, momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="carrito"]')).toBeTruthy();
    expect(texto()).toContain('Tienes un carrito sin terminar · 2 unidades');
    mandar(EVT.carrito, { lineas: [], totalLineas: 0, momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="carrito"]')).toBeFalsy();
  });
});

describe('preferencias-cambiadas@1 (lo escucha Datos)', () => {
  it('traduce «Mis pedidos» y escribe las fechas al estilo del idioma', async () => {
    mandar(EVT.sesion, sesion('u1'));
    mandar(EVT.preferencias, { idioma: 'en', densidad: 'comoda', momento: ahora() });
    await espera();
    expect(texto()).toContain('My orders');
    expect(texto()).not.toContain('Mis pedidos');
    expect(texto()).toContain(fechaEn('2026-10-20', 'en'));
    expect(el.getAttribute('lang')).toBe('en');
    mandar(EVT.preferencias, { idioma: 'es', densidad: 'comoda', momento: ahora() });
    await espera();
    expect(texto()).toContain('Mis pedidos');
  });

  it('en densidad compacta junta la pieza y en cómoda la vuelve a separar', async () => {
    mandar(EVT.preferencias, { idioma: 'es', densidad: 'compacta', momento: ahora() });
    await espera();
    expect(el.hasAttribute('data-compacta')).toBe(true);
    mandar(EVT.preferencias, { idioma: 'es', densidad: 'comoda', momento: ahora() });
    await espera();
    expect(el.hasAttribute('data-compacta')).toBe(false);
  });

  it('un idioma sin textos propios usa inglés y su propio formato de fecha', () => {
    expect(textosDe('lt').misPedidos).toBe('My orders');
    expect(textosDe('es-ES').misPedidos).toBe('Mis pedidos');
    expect(fechaEn('2026-12-09', 'es')).toMatch(/9/);
  });
});

describe('seleccion-cambiada@1 (lo escucha Datos)', () => {
  it('con sesión dice si el producto ya está en un pedido anterior, y se quita al cerrar la ficha', async () => {
    mandar(EVT.sesion, sesion('u1'));
    mandar(EVT.seleccion, { productoId: 'prod-109', nombre: 'Gorra bordada', precio: 12, momento: ahora() });
    await espera();
    expect(texto()).toContain('Estás mirando Gorra bordada');
    expect(texto()).toContain('Ya lo pediste en PED-125');
    mandar(EVT.seleccion, { productoId: 'prod-114', nombre: 'Termo', precio: 15, momento: ahora() });
    await espera();
    expect(texto()).toContain('Todavía no lo has pedido');
    mandar(EVT.seleccion, { productoId: null, nombre: null, precio: null, momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="seleccion"]')).toBeFalsy();
  });

  it('sin sesión cuenta en cuántos pedidos de la tienda está', async () => {
    mandar(EVT.sesion, cerrar());
    mandar(EVT.seleccion, { productoId: 'prod-102', nombre: 'Sudadera con capucha', precio: 39.95, momento: ahora() });
    await espera();
    expect(texto()).toMatch(/Está en \d+ pedidos? de la tienda/);
  });
});

describe('checkout-iniciado@1 (lo escucha Datos)', () => {
  it('prepara «Mis pedidos» con el aviso de pedido en curso y lo quita al confirmarse el pedido', async () => {
    mandar(EVT.sesion, sesion('u1'));
    mandar(EVT.checkout, { totalLineas: 2, totalImporte: 39.98, moneda: 'USD', momento: ahora() });
    await espera();
    const aviso = el.shadowRoot.querySelector('[data-aviso="checkout"]');
    expect(aviso).toBeTruthy();
    expect(aviso.textContent).toContain('Pedido en curso');
    expect(aviso.textContent).toMatch(/39,98/);
    expect(aviso.textContent).toMatch(/US\$|USD/);
    mandar(EVT.pedido2, { pedidoId: 'PED-CO-1', usuarioId: 'u1', creadoEn: ahora(), total: 39.98, moneda: 'USD', lineas: [{ productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 19.99, cantidad: 2 }] });
    await espera(250);
    expect(el.shadowRoot.querySelector('[data-aviso="checkout"]')).toBeFalsy();
    expect(texto()).toContain('PED-CO-1');
  });

  it('un checkout con el carrito vacío no muestra nada', async () => {
    mandar(EVT.checkout, { totalLineas: 0, totalImporte: 0, moneda: 'EUR', momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="checkout"]')).toBeFalsy();
  });
});

describe('desmontar', () => {
  it('al quitar la pieza deja de escuchar todos los eventos (también los nuevos)', async () => {
    el.remove();
    const antes = el.shadowRoot.innerHTML;
    mandar(EVT.carrito, { lineas: [{ productoId: 'p', nombre: 'n', precio: 1, cantidad: 3 }], totalLineas: 3, momento: ahora() });
    mandar(EVT.preferencias, { idioma: 'en', densidad: 'compacta', momento: ahora() });
    await espera();
    expect(el.shadowRoot.innerHTML).toBe(antes);
    expect(el.hasAttribute('data-compacta')).toBe(false);
    document.body.appendChild(el); // para afterEach
  });
});

it('los datos siguen en IndexedDB entre montajes', async () => {
  expect((await datos.todos('pedidos')).length).toBeGreaterThanOrEqual(7);
});
