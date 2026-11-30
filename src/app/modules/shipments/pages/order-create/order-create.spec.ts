import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ShipmentStore } from '../../services/shipment-store';
import { shipmentsRoutes } from '../../shipments.routes';

describe('Форма публикации груза', () => {
  beforeEach(() => {
    localStorage.removeItem('riskcarrier:shipper:shipments:v1');
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'orders', children: shipmentsRoutes }])],
    });
  });

  afterEach(() => {
    localStorage.removeItem('riskcarrier:shipper:shipments:v1');
  });

  it('отмечает обязательные поля, переводит фокус на первую ошибку и не создаёт груз', async () => {
    const harness = await RouterTestingHarness.create('/orders/new');
    const store = TestBed.inject(ShipmentStore);
    const previous = store.shipments();
    const form = harness.routeNativeElement!.querySelector('form')!;

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();

    expect(document.activeElement?.id).toBe('from');
    expect(form.querySelector('#from')?.getAttribute('aria-describedby')).toBe('from-error');
    expect(form.querySelector('#from-error')?.textContent).toContain('Укажите город погрузки.');
    expect(form.querySelector('#delivery-error')?.textContent).toContain(
      'Укажите срок целым числом от 1 дня.',
    );
    expect(TestBed.inject(Router).url).toBe('/orders/new');
    expect(store.shipments()).toEqual(previous);
  });

  it('при отмене возвращается к списку, не сохраняя введённые поля', async () => {
    const harness = await RouterTestingHarness.create('/orders/new');
    const store = TestBed.inject(ShipmentStore);
    const previous = store.shipments();
    const page = harness.routeNativeElement!;
    const cargo = page.querySelector<HTMLTextAreaElement>('#cargo')!;
    cargo.value = 'Перевозка оборудования';
    cargo.dispatchEvent(new Event('input', { bubbles: true }));

    const cancel = [...page.querySelectorAll<HTMLAnchorElement>('form a')].find(
      (link) => link.textContent?.trim() === 'Отмена',
    )!;
    cancel.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(TestBed.inject(Router).url).toBe('/orders');
    expect(store.shipments()).toEqual(previous);
  });
});
