import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {InventoryApi} from '../data-access/inventory.api';
import type {EntryOption} from '../data-access/inventory.models';
import {GcEntryUnitSelect} from './entry-unit-select';

const base:EntryOption={tipo:'BASE',id:'ml',nombre:'Mililitro',codigo:'ML',factor:'1',proveedor:null};
const carton:EntryOption={tipo:'PRESENTACION',id:'p1',nombre:'Botella 1 L',codigo:null,factor:'1000',proveedor:null};

async function emitted(preselect:boolean){
 TestBed.configureTestingModule({imports:[GcEntryUnitSelect],
  providers:[{provide:InventoryApi,useValue:{entryOptions:()=>of([base,carton])}}]});
 const fixture=TestBed.createComponent(GcEntryUnitSelect);
 const options:(EntryOption|null)[]=[];
 fixture.componentInstance.optionChange.subscribe(o=>options.push(o));
 fixture.componentRef.setInput('id','unit');
 fixture.componentRef.setInput('branchId','branch-1');
 fixture.componentRef.setInput('articleId','milk');
 fixture.componentRef.setInput('preselect',preselect);
 fixture.detectChanges();
 await fixture.whenStable();
 return options;
}

describe('GcEntryUnitSelect',()=>{
 it('emits the only presentation once the options load',async()=>{
  expect((await emitted(true)).at(-1)).toEqual(carton);
 });
 it('emits the base unit when preselection is off',async()=>{
  expect((await emitted(false)).at(-1)).toEqual(base);
 });
});
