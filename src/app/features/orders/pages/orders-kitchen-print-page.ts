import {Component,computed,effect,inject,signal,untracked} from '@angular/core';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {firstValueFrom} from 'rxjs';
import {GcBrandingService} from '../../../core/branding/gc-branding.service';
import {GcBranchContext} from '../../../core/organization/gc-branch-context';
import {formatInstant} from '../../../shared/formatting';
import {OrdersAccess} from '../data-access/orders-access';
import {OrdersApi} from '../data-access/orders.api';
import type {KitchenTicket} from '../data-access/orders.models';
import {ticketModeText,qtyText,orderFriendlyError} from '../data-access/orders.helpers';
import {printableKitchenLines,kitchenModifierNames} from '../printing/thermal-print.helpers';
import {canShareFiles,sharePdf} from '../printing/share-pdf.helpers';
@Component({
 selector:'gc-orders-kitchen-print-page',
 imports:[RouterLink],
 template:`
 <main class="gc-thermal-page">
  <header class="gc-thermal-controls">
   <a routerLink="/orders/kitchen">← Cocina</a>
   <div class="gc-thermal-toolbar gc-print-toolbar">
    <nav class="gc-print-modes" aria-label="Tipo de comanda">
     <span class="gc-print-mode gc-print-mode--active" aria-current="page"
      title="Solo productos que requieren preparación">Comanda de preparación</span>
     @if(access.canViewDetail()){
      @if(ticket()?.orden?.id;as orderId){
       <a class="gc-print-mode" [routerLink]="['/orders/print',orderId]"
        title="Comprobante para el cliente, con todos los productos">Pedido</a>
      }
     }
    </nav>
    <button type="button" [disabled]="busy()||!ticket()" (click)="print()">Imprimir preparación</button>
    <button type="button" [disabled]="busy()||!ticket()||sharing()" (click)="share()">
     {{sharing()?'Enviando…':shareLabel()}}</button>
   </div>
   @if(shareError()){<p role="alert" class="gc-thermal-error">{{shareError()}}</p>}
  </header>
  @if(busy()){<p role="status">Cargando comanda…</p>}
  @if(error()){<p role="alert" class="gc-thermal-error">{{error()}}</p>}
  @if(ticket();as data){
   <article class="gc-thermal-paper" aria-label="Comanda interna para preparar">
    <header class="gc-thermal-head">
     <strong>COMANDA</strong>
     <strong class="gc-thermal-number">{{data.numero}}</strong>
     <span class="gc-thermal-muted">{{time(data.enviadaEn)}}</span>
    </header>
    <section class="gc-thermal-divider">
     <div><span>Orden</span><strong>{{data.orden?.numero??'—'}}</strong></div>
     <div><span>Estación</span><span>{{data.estacion?.nombre??'—'}}</span></div>
     @if(data.orden){
      <div><span>Tipo</span><strong>{{mode(data.orden.modalidad)}}</strong></div>
     }
     @if(data.orden?.ocupacionMesa?.mesa?.numero){
      <div><span>Mesa</span><strong>{{data.orden?.ocupacionMesa?.mesa?.numero}}</strong></div>
      @if(data.orden?.ocupacionMesa?.mesa?.sala?.nombre){
       <div><span>Sala</span><strong>{{data.orden?.ocupacionMesa?.mesa?.sala?.nombre}}</strong></div>
      }
     }
     @if(data.orden?.cliente){
      <div><span>Cliente</span><strong>{{data.orden?.cliente?.nombre}}</strong></div>
     }
    </section>
    @if(data.orden?.observaciones){
     <section class="gc-thermal-note"><strong>Nota de pedido</strong>
      <p>{{data.orden?.observaciones}}</p></section>
    }
    <section class="gc-thermal-lines">
     @for(line of activeLines(data);track line.id){
      <article class="gc-thermal-line">
       <strong>{{quantity(line.cantidad)}} × {{line.ordenLinea?.nombreSnapshot??
        line.ordenLinea?.variante?.producto?.nombre??'Producto'}}</strong>
       @for(modifier of modifiers(line.ordenLinea?.ordenLineaModificadoresComoOrdenLinea);track $index){
        <span class="gc-thermal-mod">+ {{modifier}}</span>
       }
       @if(line.ordenLinea?.notasCocina||line.notasSnapshot){
        <p class="gc-thermal-line-note">Nota: {{line.ordenLinea?.notasCocina??line.notasSnapshot}}</p>
       }
      </article>
     }@empty{<p>No hay líneas activas en esta comanda.</p>}
    </section>
    @if(data.tambienEntregar?.length){
     <section class="gc-thermal-note">
      <strong>TAMBIÉN INCLUIR</strong>
      @for(extra of data.tambienEntregar;track extra.id){
       <p>{{quantity(extra.cantidad)}} × {{extra.nombreSnapshot}}</p>
      }
     </section>
    }
   </article>
  }
 </main>`
})
export class GcOrdersKitchenPrintPage{
 private readonly route=inject(ActivatedRoute);
 private readonly api=inject(OrdersApi);
 protected readonly access=inject(OrdersAccess);
 private readonly branch=inject(GcBranchContext);
 protected readonly branding=inject(GcBrandingService);
 protected readonly ticket=signal<KitchenTicket|null>(null);
 protected readonly busy=signal(false);
 protected readonly error=signal('');
 protected readonly sharing=signal(false);
 protected readonly shareError=signal('');
 protected readonly shareLabel=computed(()=>canShareFiles()?'Enviar por WhatsApp':'Descargar PDF');
 protected readonly activeLines=printableKitchenLines;
 protected readonly modifiers=kitchenModifierNames;
 protected readonly quantity=qtyText;
 protected readonly mode=ticketModeText;
 private generation=0;
 constructor(){
  effect(()=>{
   const branchId=this.branch.branchId();
   untracked(()=>{this.generation++;this.ticket.set(null);
    if(branchId)void this.load(branchId);
   });
  });
 }
 protected time(date:string){
  try{return formatInstant(date,this.branch.active()?.zonaHoraria??'America/Guatemala')}
  catch{return date}
 }
 protected async load(branchId:string){
  if(!this.access.canKitchenRead()){
   this.error.set('Se necesita permiso para leer comandas.');return;
  }
  const id=this.route.snapshot.paramMap.get('id');
  if(!id)return;
  const gen=++this.generation;this.busy.set(true);this.error.set('');
  try{
   const data=await firstValueFrom(this.api.ticket(id));
   if(gen===this.generation&&branchId===this.branch.branchId())this.ticket.set(data);
  }catch(e){if(gen===this.generation)this.error.set(orderFriendlyError(e))}
  finally{if(gen===this.generation)this.busy.set(false)}
 }
 protected print(){if(this.ticket())window.print()}
 protected async share(){
  const data=this.ticket();
  if(!data||this.sharing())return;
  this.sharing.set(true);this.shareError.set('');
  try{
   const blob=await firstValueFrom(this.api.ticketReceiptPdf(data.id));
   const outcome=await sharePdf(blob,'comanda-'+data.numero+'.pdf','Comanda '+data.numero,
    'Comanda de preparación '+this.branding.name()+' — '+data.numero+'.');
   if(outcome==='downloaded')
    this.shareError.set('Se descargó el PDF — adjúntalo manualmente en WhatsApp.');
  }catch(e){
   this.shareError.set(orderFriendlyError(e));
  }finally{
   this.sharing.set(false);
  }
 }
}
