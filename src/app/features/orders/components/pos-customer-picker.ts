import {Component,computed,input,output} from '@angular/core';

export interface PosCustomer{id:string;nombre:string}
/** Typed at the till; the server creates it together with the order. */
export interface PosNewCustomer{nombre:string;telefono:string}

/** The same person however the accent was typed; the ñ stays, «Peña» is not «Pena». */
const comparable=(value:string)=>value.trim().replace(/\s+/g,' ').normalize('NFD')
 .replace(/[\u0300-\u0302\u0308]/g,'').normalize('NFC').toLocaleLowerCase('es');

/**
 * POS-only customer field: type a name, tap a match or add it. Presentational — the page
 * owns the typed text, the search and the chosen customer. Matches are listed in the flow
 * (not in a floating panel) so a phone keyboard cannot cover or clip them.
 */
@Component({
 selector:'gc-pos-customer-picker',
 template:`
  <div class="ord-customer">
   @if(chosenName();as name){
    <span class="ord-customer-title">Cliente</span>
    <div class="ord-customer-chosen">
     <span class="ord-customer-avatar" aria-hidden="true">{{initial()}}</span>
     <span class="ord-customer-name">
      <strong>{{name}}</strong>
      <small>{{draft()?'Nuevo · se guarda con el pedido':'Cliente registrado'}}</small>
     </span>
     <button type="button" class="ord-customer-clear" [disabled]="disabled()"
      [attr.aria-label]="clearLabel()+' cliente '+name" (click)="cleared.emit()">{{clearLabel()}}</button>
    </div>
    @if(draft();as current){
     <input type="tel" class="ord-customer-phone" maxlength="45" autocomplete="off"
      aria-label="Teléfono del cliente (opcional)" placeholder="Teléfono (opcional)"
      [value]="current.telefono" [disabled]="disabled()"
      (input)="phoneChange.emit($any($event.target).value)"/>
    }
   } @else {
    <label class="ord-customer-title" for="pos-cliente">Cliente (opcional)</label>
    <input id="pos-cliente" type="text" maxlength="100" autocomplete="off" autocapitalize="words"
     enterkeyhint="done" aria-controls="pos-cliente-opciones" [placeholder]="placeholder()"
     [value]="query()" [disabled]="disabled()"
     (input)="queryChange.emit($any($event.target).value)"
     (keydown.enter)="confirm($event)" (keydown.escape)="discard($event)"/>
    @if(hasMenu()){
     <div id="pos-cliente-opciones" class="ord-customer-menu">
      @if(results().length){
       <ul aria-label="Clientes que coinciden">
        @for(customer of results();track customer.id){
         <li><button type="button" class="ord-customer-option" [disabled]="disabled()"
          (click)="picked.emit(customer)">{{customer.nombre}}</button></li>
        }
       </ul>
      }
      <p role="status" class="ord-muted">
       @if(loading()){Buscando…}@else if(failed()){No se pudo buscar clientes.}
      </p>
      @if(canAdd()){
       <button type="button" class="ord-customer-add" [disabled]="disabled()"
        (click)="added.emit(term())">+ Añadir «{{term()}}»</button>
      }
     </div>
    }
   }
  </div>`,
})
export class GcPosCustomerPicker{
 readonly query=input('');
 readonly results=input<PosCustomer[]>([]);
 readonly loading=input(false);
 readonly failed=input(false);
 readonly selected=input<PosCustomer|null>(null);
 readonly draft=input<PosNewCustomer|null>(null);
 readonly disabled=input(false);
 readonly placeholder=input('Nombre del cliente');
 readonly clearLabel=input('Quitar');
 readonly queryChange=output<string>();
 readonly picked=output<PosCustomer>();
 readonly added=output<string>();
 readonly phoneChange=output<string>();
 readonly cleared=output<void>();
 protected readonly term=computed(()=>this.query().trim().replace(/\s+/g,' '));
 protected readonly chosenName=computed(()=>this.draft()?.nombre??this.selected()?.nombre??'');
 protected readonly initial=computed(()=>this.chosenName().trim().charAt(0).toLocaleUpperCase('es'));
 /** Without this, a single letter with no matches would leave an empty bordered box. */
 protected readonly hasMenu=computed(()=>
  !!this.term()&&(!!this.results().length||this.loading()||this.failed()||this.canAdd()));
 private readonly exact=computed(()=>{
  const wanted=comparable(this.query());
  return this.results().find(customer=>comparable(customer.nombre)===wanted)??null;
 });
 /** Offered whenever no customer has that exact name — "Julio" next to "Julio Pérez" too. */
 protected readonly canAdd=computed(()=>this.term().length>=2&&!this.loading()&&!this.exact());

 /** Enter takes the exact match, or adds the name when nothing matches. */
 protected confirm(event:Event){
  event.preventDefault();
  if(this.disabled()||this.loading())return;
  const match=this.exact();
  if(match)this.picked.emit(match);
  else if(!this.results().length&&this.canAdd())this.added.emit(this.term());
 }
 protected discard(event:Event){
  if(!this.query())return;
  event.preventDefault();
  event.stopPropagation();
  this.queryChange.emit('');
 }
}
