import {NO_ERRORS_SCHEMA,signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {of} from 'rxjs';
import {vi} from 'vitest';
import {GcBranchContext} from '../../../core/organization/gc-branch-context';
import {GcRealtimeService} from '../../../core/realtime/gc-realtime.service';
import {GcNotificationService} from '../../../core/ux/gc-notification.service';
import {ConfirmDialogService} from '../../../design-system/confirm-dialog/confirm-dialog.service';
import {GcSearchSelect} from '../../../design-system/forms/gc-search-select';
import {OrdersAccess} from '../data-access/orders-access';
import {OrdersApi} from '../data-access/orders.api';
import {GcOrdersNav} from '../orders-nav';
import {GcOrdersKitchenPage} from './orders-kitchen-page';

describe('Cocina: buscar comandas',()=>{
 const queue=vi.fn();
 const tickets=vi.fn();
 const report={data:[],meta:{page:1,limit:30,total:0,totalPages:0},
  totals:{pending:0,preparing:0,readyToDeliver:0,delivered:0}};

 async function render(){
  queue.mockReset().mockReturnValue(of(report));
  tickets.mockReset().mockReturnValue(of(report));
  TestBed.configureTestingModule({
   imports:[GcOrdersKitchenPage],
   providers:[provideRouter([]),
    {provide:OrdersApi,useValue:{queue,tickets,stations:()=>of([])}},
    {provide:OrdersAccess,useValue:{canKitchenRead:()=>true,canKitchenManage:()=>false}},
    {provide:GcBranchContext,useValue:{branchId:signal('b1'),branches:signal([])}},
    {provide:GcRealtimeService,useValue:{listen:()=>()=>undefined}},
    {provide:GcNotificationService,useValue:{}},
    {provide:ConfirmDialogService,useValue:{}}]});
  TestBed.overrideComponent(GcOrdersKitchenPage,{
   remove:{imports:[GcOrdersNav,GcSearchSelect]},add:{schemas:[NO_ERRORS_SCHEMA]}});
  const fixture=TestBed.createComponent(GcOrdersKitchenPage);
  await fixture.whenStable();
  const host=fixture.nativeElement as HTMLElement;
  const input=host.querySelector<HTMLInputElement>('#kitchen-search')!;
  const type=(value:string)=>{input.value=value;input.dispatchEvent(new Event('input'))};
  const tab=(label:string)=>[...host.querySelectorAll<HTMLButtonElement>('.ord-kitchen-tabs button')]
   .find(b=>b.textContent?.trim()===label)!.click();
  return {fixture,host,type,tab};
 }
 const typedPause=()=>new Promise(done=>setTimeout(done,450));

 it('searches once the typing stops and keeps the term in the other tabs',async()=>{
  const {fixture,host,type,tab}=await render();
  queue.mockClear();
  type('jo');type('jose ');
  expect(queue).not.toHaveBeenCalled();
  await typedPause();
  await fixture.whenStable();
  expect(queue).toHaveBeenCalledOnce();
  expect(queue.mock.calls[0][0]).toMatchObject({search:'jose',vista:'ACTIVAS',page:1});
  expect(host.querySelector('.ord-empty')?.textContent).toContain('Sin coincidencias con «jose»');
  tab('Entregadas');
  expect(queue.mock.calls[1][0]).toMatchObject({search:'jose',vista:'ENTREGADAS'});
  tab('Canceladas');
  expect(tickets.mock.calls[0][0]).toMatchObject({search:'jose',estado:'CANCELADA'});
 });

 it('stops filtering when the box is emptied',async()=>{
  const {fixture,host,type}=await render();
  type('mesa 3');
  await typedPause();
  type('');
  await typedPause();
  await fixture.whenStable();
  expect(queue.mock.lastCall![0].search).toBeUndefined();
  expect(host.querySelector('.ord-empty')?.textContent).toContain('No hay comandas pendientes');
 });
});
