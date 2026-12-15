/**
 * @2 firmados el 14/12 (obligatorios en Pages el 16/12):
 * Datos manda lista-pedidos-cambiada@2 (causa + revision) y escucha carrito-cambiado@2 (moneda).
 * Incluye la secuencia de integración del 16/12 (pasos 5, 6 y 7) vista desde Datos.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EVT, CAUSAS, siguienteRevision, detalleLista2, totalCarrito } from './ucjc-datos.js';

const espera = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const mandar = (n, detail) => window.dispatchEvent(new CustomEvent(n, { detail }));
const ahora = () => new Date().toISOString();
const sesion = (id = 'u1', nombre = 'Ana Ruiz') => ({ autenticado: true, usuario: { id, email: `${id}@ucjc.edu`, nombre }, momento: ahora() });
const cerrar = () => ({ autenticado: false, usuario: null, momento: ahora() });

let el;
let v1;
let v2;
const o1 = (e) => v1.push(e.detail);
const o2 = (e) => v2.push(e.detail);
const txt = () => el.shadowRoot.textContent.replace(/\s+/g, ' ');

beforeEach(async () => {
  v1 = []; v2 = [];
  window.addEventListener(EVT.lista, o1);
  window.addEventListener(EVT.lista2, o2);
  el = document.createElement('ucjc-pedidos');
  document.body.appendChild(el);
  await espera();
});
afterEach(() => {
  window.removeEventListener(EVT.lista, o1);
  window.removeEventListener(EVT.lista2, o2);
  el.remove();
});

describe('lista-pedidos-cambiada@2 (lo manda Datos)', () => {
  it('al cargar manda @1 y @2; el @2 lleva exactamente los seis campos y causa «carga»', () => {
    expect(v1.length).toBeGreaterThan(0);
    const d = v2.at(-1);
    expect(Object.keys(d).sort()).toEqual(['causa', 'momento', 'revision', 'totalPedidos', 'ultimoPedidoId', 'usuarioId']);
    expect(d.causa).toBe('carga');
    expect(Number.isInteger(d.revision) && d.revision >= 1).toBe(true);
    const { causa, revision, ...resto } = d;
    expect(resto).toEqual({ ...v1.at(-1), momento: resto.momento }); // mismos datos que el @1
  });

  it('secuencia 16/12: login → pedido → logout → login, con causa correcta y revision creciente por usuario', async () => {
    mandar(EVT.sesion, cerrar());
    await espera();
    mandar(EVT.sesion, sesion('u-seq'));
    await espera();
    const login1 = v2.at(-1);
    expect(login1).toMatchObject({ usuarioId: 'u-seq', causa: 'login', totalPedidos: 0, ultimoPedidoId: null });

    mandar(EVT.pedido2, { pedidoId: 'PED-SEQ-1', usuarioId: 'u-seq', creadoEn: ahora(), total: 43.98, moneda: 'USD', lineas: [{ productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 21.99, cantidad: 2 }] });
    await espera(250);
    const pedido = v2.at(-1);
    expect(pedido).toMatchObject({ usuarioId: 'u-seq', causa: 'pedido', totalPedidos: 1, ultimoPedidoId: 'PED-SEQ-1' });
    expect(pedido.revision).toBeGreaterThan(login1.revision);
    expect(txt()).toContain('PED-SEQ-1');

    mandar(EVT.sesion, cerrar());
    await espera();
    expect(v2.at(-1)).toMatchObject({ usuarioId: null, totalPedidos: 0, ultimoPedidoId: null, causa: 'logout' });
    expect(txt()).not.toContain('PED-SEQ-1'); // paso 6: lista vacía en pantalla

    mandar(EVT.sesion, sesion('u-seq'));
    await espera();
    const login2 = v2.at(-1);
    expect(login2).toMatchObject({ usuarioId: 'u-seq', causa: 'login', totalPedidos: 1, ultimoPedidoId: 'PED-SEQ-1' }); // paso 7: vuelven
    expect(login2.revision).toBeGreaterThan(pedido.revision);
    expect(txt()).toContain('PED-SEQ-1');
  });

  it('una sesión ya abierta al cargar (sin «sin sesión» antes) es causa «carga», no «login»', async () => {
    el.remove();
    sessionStorage.clear();
    const nuevo = document.createElement('ucjc-pedidos');
    document.body.appendChild(nuevo);
    mandar(EVT.sesion, sesion('u-restaurado'));
    await espera(200);
    expect(v2.filter((d) => d.usuarioId === 'u-restaurado').at(-1).causa).toBe('carga');
    nuevo.remove();
    document.body.appendChild(el);
  });

  it('el @1 y el @2 del mismo pedido producen un solo anuncio con causa «pedido»', async () => {
    mandar(EVT.sesion, cerrar());
    await espera();
    mandar(EVT.sesion, sesion('u-par'));
    await espera();
    const n = v2.length;
    const base = { pedidoId: 'PED-PAR-1', usuarioId: 'u-par', creadoEn: ahora(), total: 10, lineas: [{ productoId: 'prod-101', nombre: 'Camiseta', precio: 10, cantidad: 1 }] };
    mandar(EVT.pedido2, { ...base, moneda: 'EUR' });
    mandar(EVT.pedido1, base);
    await espera(300);
    const nuevos = v2.slice(n);
    expect(nuevos.filter((d) => d.causa === 'pedido')).toHaveLength(1);
  });

  it('la misma sesión reenviada por Identidad no se anuncia otra vez', async () => {
    mandar(EVT.sesion, sesion('u-rep'));
    await espera();
    const n = v2.length;
    mandar(EVT.sesion, sesion('u-rep'));
    mandar(EVT.sesion, sesion('u-rep'));
    await espera();
    expect(v2.length).toBe(n);
  });

  it('un logout repetido sin sesión no se anuncia otra vez', async () => {
    mandar(EVT.sesion, cerrar());
    await espera();
    const n = v2.length;
    mandar(EVT.sesion, cerrar());
    await espera();
    expect(v2.length).toBe(n);
  });

  it('«Actualizar lista» manda @2 con causa «carga» y revision mayor', async () => {
    mandar(EVT.sesion, sesion('u-act'));
    await espera();
    const antes = v2.at(-1).revision;
    el.shadowRoot.querySelector('[data-accion="actualizar"]').click();
    await espera();
    expect(v2.at(-1)).toMatchObject({ usuarioId: 'u-act', causa: 'carga' });
    expect(v2.at(-1).revision).toBeGreaterThan(antes);
  });

  it('revision es una serie por usuario (y otra para null) que siempre crece', () => {
    const a1 = siguienteRevision('ra');
    const b1 = siguienteRevision('rb');
    const a2 = siguienteRevision('ra');
    const n1 = siguienteRevision(null);
    const n2 = siguienteRevision(null);
    expect(a2).toBe(a1 + 1);
    expect(b1).toBe(1);
    expect(n2).toBe(n1 + 1);
  });

  it('detalleLista2 solo acepta las cuatro causas del contrato', () => {
    expect(CAUSAS).toEqual(['carga', 'pedido', 'logout', 'login']);
    expect(() => detalleLista2([], 'x', 'porque-si')).toThrow();
    expect(detalleLista2([], 'x', 'login')).toMatchObject({ usuarioId: 'x', totalPedidos: 0, ultimoPedidoId: null, causa: 'login' });
  });
});

describe('carrito-cambiado@2 (lo escucha Datos)', () => {
  const linea = { productoId: 'prod-101', nombre: 'Camiseta UCJC', precio: 21.99, cantidad: 3 };

  it('muestra unidades e importe en la moneda del carrito (escenario camiseta: 1 línea · cantidad 3)', async () => {
    mandar(EVT.carrito2, { lineas: [linea], totalLineas: 3, moneda: 'USD', momento: ahora() });
    await espera();
    const aviso = el.shadowRoot.querySelector('[data-aviso="carrito"]');
    expect(aviso.textContent).toContain('3 unidades');
    expect(aviso.textContent).toMatch(/65,97/);
    expect(aviso.textContent).toMatch(/US\$|USD/);
  });

  it('cuando ya ha llegado un @2, un @1 (sin moneda) no lo pisa', async () => {
    mandar(EVT.carrito2, { lineas: [linea], totalLineas: 3, moneda: 'GBP', momento: ahora() });
    mandar(EVT.carrito, { lineas: [{ ...linea, cantidad: 9 }], totalLineas: 9, momento: ahora() });
    await espera();
    const aviso = el.shadowRoot.querySelector('[data-aviso="carrito"]').textContent;
    expect(aviso).toContain('3 unidades');
    expect(aviso).toMatch(/£|GBP/);
  });

  it('carrito @2 vacío quita el aviso; un @2 sin moneda válida se ignora', async () => {
    mandar(EVT.carrito2, { lineas: [linea], totalLineas: 3, moneda: 'EUR', momento: ahora() });
    await espera();
    mandar(EVT.carrito2, { lineas: [], totalLineas: 0, moneda: 'EUR', momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="carrito"]')).toBeNull();
    mandar(EVT.carrito2, { lineas: [linea], totalLineas: 3, moneda: 'JPY', momento: ahora() });
    await espera();
    expect(el.shadowRoot.querySelector('[data-aviso="carrito"]')).toBeNull();
  });

  it('totalCarrito suma precio × cantidad en la moneda del carrito', () => {
    expect(totalCarrito([linea, { ...linea, precio: 10, cantidad: 1 }])).toBe(75.97);
    expect(totalCarrito([])).toBe(0);
  });

  it('al desmontar deja de escuchar también los @2', async () => {
    el.remove();
    const antes = el.shadowRoot.innerHTML;
    mandar(EVT.carrito2, { lineas: [linea], totalLineas: 3, moneda: 'EUR', momento: ahora() });
    await espera();
    expect(el.shadowRoot.innerHTML).toBe(antes);
    document.body.appendChild(el);
  });
});
