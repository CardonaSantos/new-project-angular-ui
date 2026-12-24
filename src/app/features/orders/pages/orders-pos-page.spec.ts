import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { Subject, of } from 'rxjs';
import { GcBranchContext } from '../../../core/organization/gc-branch-context';
import { GcRealtimeService } from '../../../core/realtime/gc-realtime.service';
import { GcNotificationService } from '../../../core/ux/gc-notification.service';
import { ConfirmDialogService } from '../../../design-system/confirm-dialog/confirm-dialog.service';
import { CatalogApi } from '../../catalog/data-access/catalog.api';
import { DeliveryApi } from '../../delivery/data-access/delivery.api';
import { BranchesApi } from '../../organization/data-access/organization-api';
import { PaymentsAccess } from '../../payments/data-access/payments-access';
import { UsersApi } from '../../users/data-access/users.api';
import type { PosCartEntry } from '../components/pos-cart.models';
import { OrdersAccess } from '../data-access/orders-access';
import { OrdersCustomerLookup } from '../data-access/orders-customer-lookup';
import { OrdersPreferences } from '../data-access/orders-preferences';
import { OrdersApi } from '../data-access/orders.api';
import { GcOrdersPosPage } from './orders-pos-page';

interface PageInternals {
  cart: { (): PosCartEntry[]; set(value: PosCartEntry[]): void };
  existingOrder: { set(value: unknown): void };
  observations: { (): string; set(value: string): void };
  noteLimit(): number;
  newCustomer(): { nombre: string } | null;
  addCustomer(nombre: string): void;
  submit(): Promise<void>;
}

const line: PosCartEntry = {
  key: 'k1', variantId: 'v1', name: 'Café', variant: 'Normal', price: '15', currency: 'GTQ',
  quantity: 1, modifierIds: [], extras: [], notes: '', discount: '0',
};

describe('GcOrdersPosPage', () => {
  const branchId = signal<string | null>('b1');
  let reply: Subject<never>;
  let added: unknown[];

  beforeEach(async () => {
    branchId.set('b1');
    reply = new Subject<never>();
    added = [];
    const addLines = (_id: string, dto: unknown) => {
      added.push(dto);
      return reply;
    };
    await TestBed.configureTestingModule({
      imports: [GcOrdersPosPage],
      providers: [
        { provide: OrdersApi, useValue: { create: () => reply, addLines } },
        { provide: OrdersCustomerLookup, useValue: {} },
        { provide: CatalogApi, useValue: { branchMenu: () => of({ menus: [] }) } },
        { provide: BranchesApi, useValue: { config: () => of({ moneda: 'GTQ' }) } },
        { provide: ConfirmDialogService, useValue: {} },
        { provide: GcNotificationService, useValue: { show: () => undefined } },
        { provide: GcRealtimeService, useValue: { listen: () => () => undefined } },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({}) } } },
        { provide: UsersApi, useValue: {} },
        { provide: DeliveryApi, useValue: {} },
        { provide: GcBranchContext, useValue: { branchId } },
        { provide: OrdersAccess, useValue: {} },
        { provide: PaymentsAccess, useValue: {} },
        { provide: OrdersPreferences, useValue: { load: () => undefined, view: signal('counter') } },
      ],
    }).overrideComponent(GcOrdersPosPage, { set: { template: '', imports: [] } }).compileComponents();
  });

  function createPage(): PageInternals {
    const fixture = TestBed.createComponent(GcOrdersPosPage);
    TestBed.tick();
    return fixture.componentInstance as unknown as PageInternals;
  }

  it('keeps the cart and the typed customer when the server rejects the order', async () => {
    const page = createPage();
    page.cart.set([line]);
    page.addCustomer('Carlos López');

    const done = page.submit();
    TestBed.tick();
    reply.error(new Error('Stock insuficiente'));
    await done;
    TestBed.tick();

    expect(page.cart()).toEqual([line]);
    expect(page.newCustomer()?.nombre).toBe('Carlos López');
  });

  it('sends the note of a new round with the lines, and keeps it if the server rejects them', async () => {
    const page = createPage();
    page.existingOrder.set({ id: 'o1', cliente: null, observaciones: 'Sin azúcar' });
    page.cart.set([line]);
    page.observations.set('  Leche de almendra ');
    expect(page.noteLimit()).toBe(500 - 'Sin azúcar · '.length);

    const done = page.submit();
    TestBed.tick();
    reply.error(new Error('Stock insuficiente'));
    await done;

    expect(added).toEqual([expect.objectContaining({ observaciones: 'Leche de almendra' })]);
    expect(page.observations()).toBe('  Leche de almendra ');
  });

  it('still clears the order in progress when the branch changes', () => {
    const page = createPage();
    page.cart.set([line]);
    page.addCustomer('Carlos López');

    branchId.set('b2');
    TestBed.tick();

    expect(page.cart()).toEqual([]);
    expect(page.newCustomer()).toBeNull();
  });
});
