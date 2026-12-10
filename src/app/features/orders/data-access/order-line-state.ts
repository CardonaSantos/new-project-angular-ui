import type {OrderDetail,OrderLine} from './orders.models';

/** A line whose stock was already taken: a station started it, or a direct-sale item was sent. */
export function isLinePrepared(line:OrderLine):boolean{
 if(line.comandaLineasComoOrdenLinea?.some(k=>!k.canceladaEn&&(Number(k.cantidadPreparada)>0||!!k.listaEn)))
  return true;
 return Number(line.cantidadEnviada)>0&&line.variante?.producto?.tipo==='INVENTARIABLE';
}

export const orderHasPayments=(order:Pick<OrderDetail,'cuentasComoOrden'>):boolean=>
 order.cuentasComoOrden.some(a=>Number(a.pagado)>0);

/**
 * A line that was not prepared can always be cancelled. A prepared one can too while nothing
 * was charged: it leaves the total and its stock stays spent. With payments the server refuses.
 */
export const canCancelLine=(line:OrderLine,order:Pick<OrderDetail,'cuentasComoOrden'>):boolean=>
 !isLinePrepared(line)||!orderHasPayments(order);
