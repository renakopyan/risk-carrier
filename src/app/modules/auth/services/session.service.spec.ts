import { demoAccount, SessionService } from './session.service';

const sessionKey = 'riskcarrier:shipper:session';

describe('Сессия владельца груза', () => {
  beforeEach(() => {
    localStorage.removeItem(sessionKey);
  });

  afterEach(() => {
    localStorage.removeItem(sessionKey);
  });

  it('нормализует почту при входе и восстанавливает сессию из хранилища', () => {
    const session = new SessionService();

    expect(
      session.signIn('  ' + demoAccount.email.toUpperCase() + '  ', demoAccount.password),
    ).toBe(true);
    expect(session.user()).toBe(true);
    expect(localStorage.getItem(sessionKey)).toBe(demoAccount.email);
    expect(new SessionService().user()).toBe(true);
  });

  it('не восстанавливает сессию по неизвестной учётной записи', () => {
    localStorage.setItem(sessionKey, 'other@example.test');

    expect(new SessionService().user()).toBe(false);
  });

  it('не принимает правильный пароль для другой почты', () => {
    const session = new SessionService();

    expect(session.signIn('other@example.test', demoAccount.password)).toBe(false);
    expect(session.user()).toBe(false);
    expect(localStorage.getItem(sessionKey)).toBeNull();
  });
});
