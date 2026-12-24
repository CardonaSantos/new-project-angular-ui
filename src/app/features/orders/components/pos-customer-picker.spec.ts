import {TestBed} from '@angular/core/testing';
import {GcPosCustomerPicker} from './pos-customer-picker';

function render(inputs:Record<string,unknown>){
 TestBed.configureTestingModule({imports:[GcPosCustomerPicker]});
 const fixture=TestBed.createComponent(GcPosCustomerPicker);
 for(const [name,value] of Object.entries(inputs))fixture.componentRef.setInput(name,value);
 fixture.detectChanges();
 return {fixture,host:fixture.nativeElement as HTMLElement};
}

describe('POS: cliente dentro de la orden',()=>{
 it('offers to add a name that only partially matches existing customers',()=>{
  const {fixture,host}=render({query:' Julio ',results:[{id:'c1',nombre:'Julio Pérez'}]});
  const added:string[]=[];
  fixture.componentInstance.added.subscribe(name=>added.push(name));
  host.querySelector<HTMLButtonElement>('.ord-customer-add')!.click();
  expect(added).toEqual(['Julio']);
  expect(host.textContent).toContain('Julio Pérez');
 });
 it('does not offer a duplicate of an exact name, and Enter picks it',()=>{
  const {fixture,host}=render({query:'julio  pérez',results:[{id:'c1',nombre:'Julio Pérez'}]});
  const picked:string[]=[];
  fixture.componentInstance.picked.subscribe(customer=>picked.push(customer.id));
  expect(host.querySelector('.ord-customer-add')).toBeNull();
  host.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
  expect(picked).toEqual(['c1']);
 });
 it('treats a name typed without its accent as the same customer',()=>{
  const {fixture,host}=render({query:'andres lopez',results:[{id:'c1',nombre:'Andrés López'}]});
  const picked:string[]=[];
  fixture.componentInstance.picked.subscribe(customer=>picked.push(customer.id));
  expect(host.querySelector('.ord-customer-add')).toBeNull();
  host.querySelector('input')!.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
  expect(picked).toEqual(['c1']);
 });
 it('keeps the ñ apart: it is another surname',()=>{
  const {host}=render({query:'Ana Pena',results:[{id:'c1',nombre:'Ana Peña'}]});
  expect(host.querySelector('.ord-customer-add')).not.toBeNull();
 });
 it('waits for the search before offering to add',()=>{
  const {host}=render({query:'Julio',loading:true});
  expect(host.querySelector('.ord-customer-add')).toBeNull();
  expect(host.textContent).toContain('Buscando');
 });
 it('shows the chosen name, with a phone field only for a new customer',()=>{
  const {host}=render({draft:{nombre:'Julio Camposeco',telefono:''}});
  expect(host.textContent).toContain('Julio Camposeco');
  expect(host.querySelector('input[type="tel"]')).not.toBeNull();
  expect(host.querySelector('#pos-cliente')).toBeNull();
 });
});
