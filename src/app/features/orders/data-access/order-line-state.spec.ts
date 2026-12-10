import {canCancelLine,isLinePrepared,orderHasPayments} from './order-line-state';
import type {KitchenLine,OrderLine} from './orders.models';

const ticket=(over:Partial<KitchenLine>={}):KitchenLine=>({id:'k1',comandaId:'c1',ordenLineaId:'l1',
 cantidad:'1.000',cantidadPreparada:'0',listaEn:null,entregadaEn:null,canceladaEn:null,...over});
const line=(over:Partial<OrderLine>={}):OrderLine=>({id:'l1',ordenId:'o1',varianteId:'v1',cantidad:'1.000',
 cantidadEnviada:'0',precioUnitario:'25.00',subtotal:'25.00',descuento:'0.00',notasCocina:null,
 nombreSnapshot:'Café',canceladaEn:null,variante:{nombre:'Única',producto:{nombre:'Café',tipo:'PREPARADO'}},
 comandaLineasComoOrdenLinea:[],...over});

describe('Order line: can it still be cancelled',()=>{
 it('allows a line that was not sent',()=>{expect(isLinePrepared(line())).toBe(false)});
 it('allows a line sent but not started by the station',()=>{
  expect(isLinePrepared(line({cantidadEnviada:'1.000',comandaLineasComoOrdenLinea:[ticket()]}))).toBe(false);
 });
 it('blocks a line the station already started',()=>{
  expect(isLinePrepared(line({cantidadEnviada:'1.000',
   comandaLineasComoOrdenLinea:[ticket({cantidadPreparada:'1.000'})]}))).toBe(true);
 });
 it('blocks a line already marked ready',()=>{
  expect(isLinePrepared(line({comandaLineasComoOrdenLinea:[ticket({listaEn:'2026-12-10T10:00:00Z'})]}))).toBe(true);
 });
 it('ignores a cancelled kitchen line',()=>{
  expect(isLinePrepared(line({comandaLineasComoOrdenLinea:[
   ticket({cantidadPreparada:'1.000',canceladaEn:'2026-12-10T10:00:00Z'})]}))).toBe(false);
 });
 it('blocks a direct-sale item once sent, since its stock is taken then',()=>{
  const dessert={nombre:'Pie',producto:{nombre:'Pie',tipo:'INVENTARIABLE'}};
  expect(isLinePrepared(line({cantidadEnviada:'1.000',variante:dessert}))).toBe(true);
  expect(isLinePrepared(line({cantidadEnviada:'0',variante:dessert}))).toBe(false);
 });
});

describe('Order line: cancelling a prepared line depends on payments',()=>{
 const prepared=line({cantidadEnviada:'1.000',comandaLineasComoOrdenLinea:[ticket({cantidadPreparada:'1.000'})]});
 const bill=(pagado:string)=>({cuentasComoOrden:[{id:'a1',estado:'ABIERTA',total:'202.00',pagado}]});
 it('allows a prepared line while nothing was charged',()=>{
  expect(orderHasPayments(bill('0.00'))).toBe(false);
  expect(canCancelLine(prepared,bill('0.00'))).toBe(true);
 });
 it('blocks a prepared line once something was charged',()=>{
  expect(orderHasPayments(bill('50.00'))).toBe(true);
  expect(canCancelLine(prepared,bill('50.00'))).toBe(false);
 });
 it('always allows a line that was not prepared',()=>{
  expect(canCancelLine(line(),bill('50.00'))).toBe(true);
 });
});
