import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { onTestFinished, vi } from 'vitest';
import type { ShipmentRow } from '../../services/shipment-store';
import { shipmentsRoutes } from '../../shipments.routes';
import { OrderDetailsPage } from './order-details';

const demo: ShipmentRow = {
  shipment: {
    id: 'RC-DEMO',
    from: 'Санкт-Петербург',
    to: 'Москва',
    cargo: 'Мебель',
    weightT: 7,
    targetPrice: 85_000,
    publishedAt: 1_700_000_000_000,
  },
  offers: [
    {
      id: 'trail',
      carrier: 'Тралмакс Логистик',
      price: 81_600,
      deliveryDays: 2,
      rating: 4.8,
      receivedAt: 1_700_000_003_000,
      risk: 8,
      level: 'low',
      factors: [],
    },
    {
      id: 'turn',
      carrier: 'Грузоворот-77',
      price: 64_600,
      deliveryDays: 4,
      rating: 3.6,
      receivedAt: 1_700_000_007_000,
      risk: 99,
      level: 'high',
      factors: [],
    },
  ],
  expectedOffers: 2,
};

function loadShipments(rows: ShipmentRow[]) {
  TestBed.inject(HttpTestingController)
    .expectOne({ method: 'GET', url: '/api/shipments' })
    .flush(rows);
}

async function loadShipment(id: string, row: ShipmentRow | null) {
  const http = TestBed.inject(HttpTestingController);
  const request = await vi.waitFor(() =>
    http.expectOne({ method: 'GET', url: '/api/shipments/' + id }),
  );
  if (row) {
    request.flush(row);
  } else {
    request.flush({ message: 'Груз не найден.' }, { status: 404, statusText: 'Not Found' });
  }
}

describe('Экран откликов', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('не опрашивает список и обновляет карточку только до получения всех откликов', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const schedule = vi.spyOn(window, 'setTimeout');
    onTestFinished(() => {
      vi.useRealTimers();
      schedule.mockRestore();
    });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'orders', children: shipmentsRoutes }]),
      ],
    });

    const pending = { ...demo, offers: [demo.offers[0]!] };
    const harness = await RouterTestingHarness.create('/orders');
    await harness.fixture.whenStable();
    loadShipments([pending]);
    await harness.fixture.whenStable();
    vi.advanceTimersByTime(10_000);
    TestBed.inject(HttpTestingController).expectNone({ method: 'GET', url: '/api/shipments' });

    await harness.navigateByUrl('/orders/RC-DEMO');
    await loadShipment('RC-DEMO', pending);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const offerTimers = () => schedule.mock.calls.filter(([, delay]) => delay === 5_000);
    expect(offerTimers()).toHaveLength(1);
    const [refresh] = offerTimers()[0]!;
    if (typeof refresh !== 'function') throw new Error('Expected an offer refresh callback');
    refresh();
    await loadShipment('RC-DEMO', demo);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(offerTimers()).toHaveLength(1);
    expect(harness.routeNativeElement?.querySelectorAll('.offer-card')).toHaveLength(2);
  });

  it('меняет порядок откликов через меню и поддерживает управление с клавиатуры', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'orders/:id', component: OrderDetailsPage }]),
      ],
    });
    const harness = await RouterTestingHarness.create('/orders/RC-DEMO');
    await loadShipment('RC-DEMO', demo);
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    const sortControl = page.querySelector<HTMLButtonElement>('#offer-sort')!;
    const menu = page.querySelector<HTMLElement>('#offer-sort-menu')!;
    const [riskOption, priceOption] =
      menu.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    const firstCarrier = () => page.querySelector('.offer-card h3')?.textContent?.trim();

    expect(menu.hidden).toBe(true);
    expect(riskOption.getAttribute('aria-checked')).toBe('true');
    expect(firstCarrier()).toBe('Тралмакс Логистик');
    expect(page.querySelector('.offer-delivery')?.textContent?.trim()).toBe('Доставка за 2 дн.');
    expect(page.querySelector('.offer-rating')?.textContent?.trim()).toBe('Рейтинг 4,8 из 5');

    sortControl.click();
    harness.detectChanges();
    expect(menu.hidden).toBe(false);
    expect(document.activeElement).toBe(riskOption);

    priceOption.click();
    harness.detectChanges();
    expect(menu.hidden).toBe(true);
    expect(priceOption.getAttribute('aria-checked')).toBe('true');
    expect(sortControl.textContent?.trim()).toBe('Сначала дешевле');
    expect(document.activeElement).toBe(sortControl);
    expect(firstCarrier()).toBe('Грузоворот-77');
    expect(page.querySelector('.offer-rating')?.textContent?.trim()).toBe('Рейтинг 3,6 из 5');

    sortControl.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    harness.detectChanges();
    expect(document.activeElement).toBe(priceOption);
    priceOption.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(riskOption);

    riskOption.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    harness.detectChanges();
    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(sortControl);
    expect(firstCarrier()).toBe('Грузоворот-77');

    sortControl.click();
    harness.detectChanges();
    riskOption.click();
    harness.detectChanges();
    expect(firstCarrier()).toBe('Тралмакс Логистик');

    sortControl.click();
    harness.detectChanges();
    page.querySelector('h2')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    harness.detectChanges();
    expect(menu.hidden).toBe(true);
  });

  it('объясняет пустую выдачу с учётом типа груза и срока', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'orders', children: shipmentsRoutes }]),
      ],
    });
    const harness = await RouterTestingHarness.create('/orders/new');
    const form = harness.routeNativeElement!.querySelector('form')!;
    const fields = {
      from: 'Санкт-Петербург',
      to: 'Москва',
      cargo: 'Свежие ягоды',
      weightT: '12',
      targetPrice: '85000',
      maxDeliveryDays: '2',
    };

    for (const [id, value] of Object.entries(fields)) {
      const field = form.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    harness.detectChanges();
    expect(form.querySelector('#cargo-type-error')?.textContent?.trim()).toBe(
      'Выберите тип груза.',
    );
    expect(document.activeElement?.id).toBe('cargoType');

    form.querySelector<HTMLInputElement>('#cargo-type-perishable')!.click();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    const request = TestBed.inject(HttpTestingController).expectOne({
      method: 'POST',
      url: '/api/shipments',
    });
    expect(request.request.body).toMatchObject({ cargoType: 'perishable', maxDeliveryDays: 2 });
    const row = {
      shipment: { ...request.request.body, id: 'RC-CREATED', publishedAt: 1 },
      offers: [],
      expectedOffers: 0,
    };
    request.flush(row, { status: 201, statusText: 'Created' });
    await loadShipment('RC-CREATED', row);
    await harness.fixture.whenStable();
    harness.detectChanges();

    const details = harness.routeNativeElement!;
    expect(details.querySelector('.offer-empty h3')?.textContent).toBe('Нет подходящих откликов');
    expect(details.querySelector('.offer-empty p')?.textContent).toContain('«Скоропортящийся»');
    expect(details.querySelector('.offer-empty p')?.textContent).toContain(
      'увеличить максимальный срок',
    );
    expect(details.querySelector('.cargo-summary')?.textContent).toContain('2 дн.');
    expect(details.querySelector('.cargo-summary')?.textContent).toContain('Скоропортящийся');
    expect(details.querySelector('.waiting, .offer-card, #offer-sort')).toBeNull();
    expect(details.querySelector('.offer-empty a')?.textContent).toBe('Разместить новый груз');

    await harness.navigateByUrl('/orders');
    loadShipments([row]);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(
      harness.routeNativeElement?.querySelector('.shipment-card .badge')?.textContent?.trim(),
    ).toBe('Нет подходящих откликов');
    expect(harness.routeNativeElement?.querySelector('.shipment-card')?.textContent).toContain(
      'Скоропортящийся',
    );
  });

  it('сохраняет груз после отмены и удаляет его из списка после подтверждения', async () => {
    if (!HTMLDialogElement.prototype.showModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
        configurable: true,
        value(this: HTMLDialogElement) {
          this.open = true;
        },
      });
      onTestFinished(() => {
        Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
      });
    }

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'orders', children: shipmentsRoutes }]),
      ],
    });
    const shipment = { ...demo.shipment, id: 'RC-DELETE', cargo: 'Тестовый груз для удаления' };
    const url = '/orders/' + shipment.id;
    const harness = await RouterTestingHarness.create(url);
    await loadShipment(shipment.id, { ...demo, shipment });
    await harness.fixture.whenStable();
    harness.detectChanges();
    const page = harness.routeNativeElement!;
    const trigger = page.querySelector<HTMLButtonElement>('.delete-trigger')!;

    trigger.click();
    harness.detectChanges();
    expect(page.querySelector('dialog[open]')?.textContent).toContain(shipment.id);

    page.querySelector<HTMLButtonElement>('dialog button[autofocus]')!.click();
    harness.detectChanges();
    expect(page.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    TestBed.inject(HttpTestingController).expectNone({ method: 'DELETE' });

    trigger.click();
    harness.detectChanges();
    page.querySelector<HTMLButtonElement>('.delete-confirm')!.click();
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'DELETE', url: '/api/shipments/RC-DELETE' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await harness.fixture.whenStable();
    loadShipments([demo]);
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Мои грузы');
    expect(harness.routeNativeElement?.textContent).not.toContain(shipment.cargo);
    expect(harness.routeNativeElement?.textContent).toContain(demo.shipment.cargo);

    await harness.navigateByUrl(url);
    await loadShipment(shipment.id, null);
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Груз не найден');
  });
});
