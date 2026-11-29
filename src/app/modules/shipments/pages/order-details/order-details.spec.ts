import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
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

  it('показывает пустую выдачу после публикации груза на один день', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: 'orders', children: shipmentsRoutes }])],
    });
    const harness = await RouterTestingHarness.create('/orders/new');
    const form = harness.routeNativeElement!.querySelector('form')!;
    const fields = {
      from: 'Санкт-Петербург',
      to: 'Москва',
      cargo: 'Мебель',
      weightT: '12',
      targetPrice: '85000',
      maxDeliveryDays: '1',
    };

    for (const [id, value] of Object.entries(fields)) {
      const field = form.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id)!;
      field.value = value;
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await harness.fixture.whenStable();
    harness.detectChanges();

    const details = harness.routeNativeElement!;
    expect(details.querySelector('.offer-empty h3')?.textContent).toBe('Нет подходящих откликов');
    expect(details.querySelector('.cargo-summary')?.textContent).toContain('1 дн.');
    expect(details.querySelector('.waiting, .offer-card, #offer-sort')).toBeNull();
    expect(details.querySelector('.offer-empty a')?.textContent).toBe('Разместить новый груз');

    await harness.navigateByUrl('/orders');
    expect(
      harness.routeNativeElement?.querySelector('.shipment-card .badge')?.textContent?.trim(),
    ).toBe('Нет подходящих откликов');
  });
});
