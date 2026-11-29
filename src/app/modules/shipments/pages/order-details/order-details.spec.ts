import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { OrderDetailsPage } from './order-details';

describe('Сортировка откликов', () => {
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
});
