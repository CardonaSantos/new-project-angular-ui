import {defaultCostMode,defaultEntryOption,entryCostPayload,entryPreview,entryUnitPayload} from './entry-units';
import type {EntryOption} from './inventory.models';

const base:EntryOption={tipo:'BASE',id:'ml',nombre:'Mililitro',codigo:'ML',factor:'1',proveedor:null};
const litre:EntryOption={tipo:'UNIDAD',id:'l',nombre:'Litro',codigo:'L',factor:'1000',proveedor:null};
const carton:EntryOption={tipo:'PRESENTACION',id:'p1',nombre:'Botella 1 L',codigo:null,factor:'1000',proveedor:null};
const jug:EntryOption={...carton,id:'p2',nombre:'Garrafa',factor:'3785'};

describe('Entry units: what a stock entry opens with',()=>{
 it('opens on the only purchase presentation, with the cost per presentation',()=>{
  const chosen=defaultEntryOption([base,litre,carton]);
  expect(chosen).toBe(carton);
  expect(defaultCostMode(chosen)).toBe('unit');
 });
 it('does not guess between several presentations',()=>{
  expect(defaultEntryOption([base,carton,jug])).toBe(base);
 });
 it('stays on the base unit, with a total cost, without a presentation',()=>{
  const chosen=defaultEntryOption([base,litre]);
  expect(chosen).toBe(base);
  expect(defaultCostMode(chosen)).toBe('total');
 });
 it('keeps the base unit when preselection is off (outbound and waste)',()=>{
  expect(defaultEntryOption([base,carton],false)).toBe(base);
 });
 it('books a Q12 carton without anyone typing a cost per ml',()=>{
  expect(entryUnitPayload(carton)).toEqual({presentacionId:'p1'});
  expect(entryCostPayload('12',defaultCostMode(carton))).toEqual({costoUnitario:'12'});
  expect(entryPreview(carton,base,'1','12','unit'))
   .toBe('= 1,000 ml · Q0.012000 por ml · total Q12.00');
 });
});
