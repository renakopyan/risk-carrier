import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { onTestFinished } from 'vitest';
import { ShipmentStore } from '../../services/shipment-store';
import { shipmentsRoutes } from '../../shipments.routes';
import { OrderDetailsPage } from './order-details';

describe('Экран откликов', () => {
  it('меняет порядок откликов через меню и поддерживает управление с клавиатуры', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'orders/:id', component: OrderDetailsPage }])],
    });
    const harness = await RouterTestingHarness.create('/orders/RC-DEMO');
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
      providers: [provideRouter([{ path: 'orders', children: shipmentsRoutes }])],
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
      providers: [provideRouter([{ path: 'orders', children: shipmentsRoutes }])],
    });
    const store = TestBed.inject(ShipmentStore);
    const shipment = store.publish({
      from: 'Тверь',
      to: 'Москва',
      cargo: 'Тестовый груз для удаления',
      cargoType: 'general',
      weightT: 2,
      targetPrice: 9000,
      maxDeliveryDays: 3,
    });
    const url = '/orders/' + shipment.id;
    const harness = await RouterTestingHarness.create(url);
    const page = harness.routeNativeElement!;
    const trigger = page.querySelector<HTMLButtonElement>('.delete-trigger')!;

    trigger.click();
    harness.detectChanges();
    expect(page.querySelector('dialog[open]')?.textContent).toContain(shipment.id);
    expect(store.shipments()).toContainEqual(shipment);

    page.querySelector<HTMLButtonElement>('dialog button[autofocus]')!.click();
    harness.detectChanges();
    expect(page.querySelector('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(store.shipments()).toContainEqual(shipment);

    trigger.click();
    harness.detectChanges();
    page.querySelector<HTMLButtonElement>('.delete-confirm')!.click();
    await harness.fixture.whenStable();
    harness.detectChanges();

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Мои грузы');
    expect(harness.routeNativeElement?.textContent).not.toContain(shipment.cargo);
    const reloadedStore = TestBed.runInInjectionContext(() => new ShipmentStore());
    expect(reloadedStore.shipments().map(({ id }) => id)).not.toContain(shipment.id);
    expect(reloadedStore.shipments().map(({ id }) => id)).toContain('RC-DEMO');

    await harness.navigateByUrl(url);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Груз не найден');
  });
});
