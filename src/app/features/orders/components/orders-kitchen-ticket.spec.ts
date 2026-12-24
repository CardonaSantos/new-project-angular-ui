import {TestBed} from '@angular/core/testing';
import {GcKitchenTicket} from './orders-ui';

function render(orden:Record<string,unknown>){
 TestBed.configureTestingModule({imports:[GcKitchenTicket]});
 const fixture=TestBed.createComponent(GcKitchenTicket);
 fixture.componentRef.setInput('ticket',{id:'t1',numero:'CO-1',estado:'PENDIENTE',
  enviadaEn:'2026-12-24T18:00:00Z',estacion:{nombre:'Barra'},comandaLineasComoComanda:[],
  orden:{numero:'ORD-1',...orden}});
 fixture.detectChanges();
 return fixture.nativeElement as HTMLElement;
}

describe('Cocina: quién, dónde y observaciones en la tarjeta',()=>{
 it('shows the table, the customer and the order notes without opening the ticket',()=>{
  const host=render({modalidad:'MESA',ocupacionMesa:{mesa:{numero:'3'}},
   cliente:{id:'c1',nombre:'Julio Pérez'},observaciones:'Sin azúcar'});
  expect(host.querySelector('.ord-ticket-who')?.textContent).toContain('Mesa 3');
  expect(host.querySelector('.ord-ticket-who')?.textContent).toContain('Julio Pérez');
  expect(host.querySelector('.ord-ticket-note')?.textContent).toContain('Sin azúcar');
 });
 it('names the room, because both rooms have a table with the same number',()=>{
  const host=render({modalidad:'MESA',ocupacionMesa:{mesa:{numero:'2',sala:{nombre:'Coffee'}}}});
  expect(host.querySelector('.ord-ticket-who')?.textContent).toContain('Mesa 2 · Coffee');
 });
 it('says how the order leaves when there is no table, and adds no empty note',()=>{
  const host=render({modalidad:'PARA_LLEVAR'});
  expect(host.querySelector('.ord-ticket-who')?.textContent).toContain('Para llevar');
  expect(host.querySelector('.ord-ticket-note')).toBeNull();
 });
});
