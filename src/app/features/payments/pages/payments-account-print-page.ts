import {Component,inject,signal,effect,untracked} from '@angular/core';
import {ActivatedRoute,RouterLink} from '@angular/router';
import {firstValueFrom} from 'rxjs';
import {GcBranchContext} from '../../../core/organization/gc-branch-context';
import {GcBrandingService} from '../../../core/branding/gc-branding.service';
import {BranchesApi} from '../../organization/data-access/organization-api';
import {PaymentsApi} from '../data-access/payments.api';
import {PaymentsAccess} from '../data-access/payments-access';
import {paymentError} from '../data-access/payments.helpers';
import type {AccountDetail} from '../data-access/payments.models';
import {thermalAmount} from '../../orders/printing/thermal-print.helpers';
import {qtyText} from '../../orders/data-access/orders.helpers';
/** Pre-bill slip of one account (a split bill or the whole order). It is not a sale receipt. */
@Component({
 selector:'gc-payments-account-print-page',
 imports:[RouterLink],
 template:`
 <main class="gc-thermal-page">
  <header class="gc-thermal-controls">
   <a [routerLink]="back()">← Volver</a>
   <div class="gc-thermal-toolbar gc-print-toolbar">
    <button type="button" [disabled]="busy()||!account()" (click)="print()">Imprimir cuenta</button>
   </div>
  </header>
  @if(busy()){<p role="status">Cargando cuenta…</p>}
  @if(error()){<p role="alert" class="gc-thermal-error">{{error()}}</p>}
  @if(account();as item){
   <article class="gc-thermal-paper" aria-label="Cuenta">
    <header class="gc-thermal-head">
     <strong class="gc-thermal-brand">{{branding.name()}}</strong>
     <strong>CUENTA</strong>
     @if(item.nombre){<strong class="gc-thermal-number">{{item.nombre}}</strong>}
    </header>
    <section class="gc-thermal-lines" aria-label="Productos de la cuenta">
     @for(line of item.lineas;track line.id){
      <article class="gc-thermal-line">
       <div><strong>{{quantity(line.cantidadAsignada)}} × {{line.ordenLinea?.nombreSnapshot??'Producto'}}</strong>
        <strong>{{money(line.importeAsignado)}}</strong></div>
      </article>
     }@empty{<p>La cuenta no tiene productos.</p>}
    </section>
    <section class="gc-thermal-total gc-thermal-divider">
     <div class="gc-thermal-big"><strong>TOTAL</strong><strong>{{money(item.total)}}</strong></div>
     @if(paid(item)){<div><span>Pagado</span><strong>{{money(item.pagado)}}</strong></div>}
    </section>
    <footer class="gc-thermal-foot"><p>Cuenta por cobrar. No es comprobante de pago.</p></footer>
   </article>
  }@else if(!busy()&&!error()){
   <p class="gc-thermal-error">No se encontró la cuenta.</p>
  }
 </main>`
})
export class GcPaymentsAccountPrintPage{
 private readonly route=inject(ActivatedRoute);
 private readonly api=inject(PaymentsApi);
 private readonly branchesApi=inject(BranchesApi);
 protected readonly branch=inject(GcBranchContext);
 protected readonly branding=inject(GcBrandingService);
 private readonly access=inject(PaymentsAccess);
 protected readonly account=signal<AccountDetail|null>(null);
 protected readonly currency=signal<string|null>(null);
 protected readonly busy=signal(false);
 protected readonly error=signal('');
 protected readonly quantity=qtyText;
 protected readonly money=(amount:string)=>thermalAmount(amount,this.currency());
 protected readonly back=()=>{const a=this.account();return a?['/payments/order',a.ordenId]:['/payments']};
 protected paid(a:AccountDetail):boolean{return Number(a.pagado)>0}
 private generation=0;
 constructor(){
  effect(()=>{
   const branchId=this.branch.branchId();
   untracked(()=>{this.generation++;this.account.set(null);this.currency.set(null);
    if(branchId)void this.load(branchId);});
  });
 }
 protected async load(branchId:string){
  if(!this.access.canRead()){this.error.set('Se requiere permiso para consultar cuentas.');return}
  const id=this.route.snapshot.paramMap.get('id');
  if(!id)return;
  const gen=++this.generation;this.busy.set(true);this.error.set('');
  try{
   const result=await firstValueFrom(this.api.account(id));
   if(gen!==this.generation||branchId!==this.branch.branchId())return;
   if(result.sucursalId!==branchId){this.error.set('La cuenta pertenece a otra sucursal.');return}
   this.account.set(result);
   try{
    const config=await firstValueFrom(this.branchesApi.config(branchId));
    if(gen===this.generation)this.currency.set(config.moneda);
   }catch{/* printable without a currency symbol */}
  }catch(e){if(gen===this.generation)this.error.set(paymentError(e))}
  finally{if(gen===this.generation)this.busy.set(false)}
 }
 protected print(){if(this.account())window.print()}
}
