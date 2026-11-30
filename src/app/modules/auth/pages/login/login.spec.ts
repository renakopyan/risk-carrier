import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../../../app.routes';
import { demoAccount, SessionService } from '../../services/session.service';

const sessionKey = 'riskcarrier:shipper:session';

function fill(page: HTMLElement, id: string, value: string) {
  const input = page.querySelector<HTMLInputElement>('#' + id)!;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  return input;
}

async function click(harness: RouterTestingHarness, selector: string) {
  harness.routeNativeElement!.querySelector<HTMLButtonElement>(selector)!.click();
  await harness.fixture.whenStable();
  harness.detectChanges();
}

describe('Вход и доступ к кабинету', () => {
  beforeEach(() => {
    localStorage.removeItem(sessionKey);
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  afterEach(() => {
    localStorage.removeItem(sessionKey);
  });

  it.each(['/orders', '/orders/new', '/orders/RC-DEMO'])(
    'отправляет гостя с %s на вход и сохраняет адрес возврата',
    async (url) => {
      const harness = await RouterTestingHarness.create(url);
      const router = TestBed.inject(Router);
      const redirect = router.parseUrl(router.url);

      expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Вход в систему');
      expect(router.url.startsWith('/login?')).toBe(true);
      expect(redirect.queryParams['next']).toBe(url);
    },
  );

  it('показывает ошибки обязательных полей при отправке пустой формы', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const page = harness.routeNativeElement!;
    const signIn = vi.spyOn(TestBed.inject(SessionService), 'signIn');

    await click(harness, 'button[type="submit"]');

    expect(page.querySelector('#email')?.getAttribute('aria-invalid')).toBe('true');
    expect(page.querySelector('#password')?.getAttribute('aria-invalid')).toBe('true');
    expect(page.textContent).toContain('Введите корректный адрес электронной почты.');
    expect(page.textContent).toContain('Введите пароль.');
    expect(signIn).not.toHaveBeenCalled();
  });

  it('показывает ошибку неверного пароля и позволяет войти после исправления', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const page = harness.routeNativeElement!;
    const router = TestBed.inject(Router);
    fill(page, 'email', demoAccount.email);
    fill(page, 'password', 'неверный пароль');

    await click(harness, 'button[type="submit"]');

    expect(page.querySelector('[role="alert"]')?.textContent).toContain(
      'Проверьте электронную почту и пароль.',
    );
    expect(router.url).toBe('/login');
    expect(localStorage.getItem(sessionKey)).toBeNull();

    fill(page, 'password', demoAccount.password);
    await click(harness, 'button[type="submit"]');

    expect(router.url).toBe('/orders');
    expect(localStorage.getItem(sessionKey)).toBe(demoAccount.email);
  });

  it('после быстрого входа возвращает владельца к запрошенному грузу', async () => {
    const harness = await RouterTestingHarness.create('/orders/RC-DEMO');

    await click(harness, '.demo-role');

    expect(TestBed.inject(Router).url).toBe('/orders/RC-DEMO');
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain('Москва');
  });

  it('после входа открывает список грузов, если адрес возврата ведёт на страницу входа', async () => {
    const harness = await RouterTestingHarness.create('/login?next=%2Flogin');

    await click(harness, '.demo-role');

    expect(TestBed.inject(Router).url).toBe('/orders');
  });

  it('отправляет владельца с действующей сессией в кабинет, а после выхода закрывает доступ', async () => {
    localStorage.setItem(sessionKey, demoAccount.email);
    const harness = await RouterTestingHarness.create('/login');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/orders');

    await click(harness, 'button[aria-label="Выйти из аккаунта"]');

    expect(router.url).toBe('/login');
    expect(localStorage.getItem(sessionKey)).toBeNull();

    await harness.navigateByUrl('/orders');
    expect(router.url).toBe('/login?next=%2Forders');
  });

  it('показывает и снова скрывает введённый пароль без изменения значения', async () => {
    const harness = await RouterTestingHarness.create('/login');
    const password = fill(harness.routeNativeElement!, 'password', 'учебный пароль');
    expect(password.type).toBe('password');

    await click(harness, 'button[aria-label="Показать пароль"]');
    expect(password.type).toBe('text');

    await click(harness, 'button[aria-label="Скрыть пароль"]');
    expect(password.type).toBe('password');
    expect(password.value).toBe('учебный пароль');
  });
});
