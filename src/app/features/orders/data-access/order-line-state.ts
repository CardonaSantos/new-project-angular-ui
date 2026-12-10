import type {OrderLine} from './orders.models';

/**
 * The server refuses to cancel a line whose stock was already taken: a prepared line (a
 * station started it) or a direct-sale item (taken when the order was sent).
 */
export function isLinePrepared(line:OrderLine):boolean{
 if(line.comandaLineasComoOrdenLinea?.some(k=>!k.canceladaEn&&(Number(k.cantidadPreparada)>0||!!k.listaEn)))
  return true;
 return Number(line.cantidadEnviada)>0&&line.variante?.producto?.tipo==='INVENTARIABLE';
}
