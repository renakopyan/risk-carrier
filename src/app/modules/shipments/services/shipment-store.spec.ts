import { TestBed } from '@angular/core/testing';
import { ShipmentStore } from './shipment-store';
import type { CargoDraft } from './shipments';

const shipmentsKey = 'riskcarrier:shipper:shipments:v1';
const startTime = new Date('2026-11-30T12:00:00Z');
const draft: CargoDraft = {
  from: 'Пермь',
  to: 'Казань',
  cargo: 'Мебель',
  cargoType: 'general',
  weightT: 7,
  targetPrice: 85_000,
  maxDeliveryDays: 4,
};

describe('Хранилище грузов', () => {
  beforeEach(() => {
    localStorage.removeItem(shipmentsKey);
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(startTime);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.removeItem(shipmentsKey);
  });

  it('публикует грузы с нормализованными полями в порядке от новых к старым', () => {
    const store = TestBed.inject(ShipmentStore);

    vi.spyOn(crypto, 'randomUUID')
      .mockReturnValueOnce('12345678-1111-4111-8111-111111111111')
      .mockReturnValueOnce('abcdef12-1111-4111-8111-111111111111');
    const first = store.publish(draft);
    vi.advanceTimersByTime(1000);
    const second = store.publish({
      ...draft,
      from: '  Тверь  ',
      cargo: '  Оборудование  ',
    });

    expect(second).toMatchObject({
      from: 'Тверь',
      cargo: 'Оборудование',
      publishedAt: startTime.getTime() + 1000,
    });
    expect(first.id).toBe('RC-12345678');
    expect(second.id).toBe('RC-ABCDEF12');
    expect(store.shipments().slice(0, 2)).toEqual([second, first]);

    const reloaded = TestBed.runInInjectionContext(() => new ShipmentStore());
    expect(reloaded.shipments()).toEqual(store.shipments());
  });

  it('отклоняет некорректный груз до записи в хранилище', () => {
    const store = TestBed.inject(ShipmentStore);
    const saved = localStorage.getItem(shipmentsKey);

    expect(() => store.publish({ ...draft, targetPrice: 0 })).toThrow('Проверьте поля груза.');
    expect(localStorage.getItem(shipmentsKey)).toBe(saved);
    expect(store.shipments().map(({ id }) => id)).toEqual(['RC-DEMO']);
  });

  it('обновляет число доступных откликов по мере хода времени', () => {
    const store = TestBed.inject(ShipmentStore);
    const published = store.publish(draft);
    const row = () => store.rowsWithOffers().find(({ shipment }) => shipment.id === published.id)!;

    expect(row().expectedOffers).toBe(5);
    expect(row().offers).toHaveLength(0);
    vi.advanceTimersByTime(4_999);
    expect(row().offers).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(row().offers).toHaveLength(1);
    vi.advanceTimersByTime(20_000);
    expect(row().offers).toHaveLength(5);
    vi.advanceTimersByTime(10_000);
    expect(row().offers).toHaveLength(5);
  });

  it('отклоняет выбор до поступления отклика и для неизвестного груза', () => {
    const store = TestBed.inject(ShipmentStore);
    const published = store.publish(draft);

    expect(store.select(published.id, 'trail')).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(store.select('RC-MISSING', 'trail')).toBe(false);
    expect(store.select(published.id, 'missing-offer')).toBe(false);
    expect(store.shipments().find(({ id }) => id === published.id)?.selected).toBeUndefined();
  });

  it('сохраняет первый выбор и число откликов при повторном открытии', () => {
    const store = TestBed.inject(ShipmentStore);
    const published = store.publish(draft);
    vi.advanceTimersByTime(10_000);
    const selectionTime = Date.now();
    const { offers } = store.rowsWithOffers().find(({ shipment }) => shipment.id === published.id)!;
    expect(offers).toHaveLength(2);

    expect(store.select(published.id, offers[0].id)).toBe(true);
    vi.advanceTimersByTime(25_000);
    expect(store.select(published.id, offers[1].id)).toBe(false);

    const reloaded = TestBed.runInInjectionContext(() => new ShipmentStore());
    const saved = reloaded.rowsWithOffers().find(({ shipment }) => shipment.id === published.id)!;
    expect(saved.shipment.selected).toEqual({
      offerId: offers[0].id,
      at: selectionTime,
    });
    expect(saved.offers.map(({ id }) => id)).toEqual(offers.map(({ id }) => id));
  });

  it('не восстанавливает удалённый демонстрационный груз из пустого списка', () => {
    const store = TestBed.inject(ShipmentStore);
    store.remove('RC-DEMO');

    const reloaded = TestBed.runInInjectionContext(() => new ShipmentStore());
    expect(reloaded.shipments()).toEqual([]);
  });

  it('подхватывает изменение списка грузов из другой вкладки', () => {
    const store = TestBed.inject(ShipmentStore);
    const remote = { ...draft, id: 'RC-REMOTE', publishedAt: Date.now() };
    localStorage.setItem(shipmentsKey, JSON.stringify([remote]));
    window.dispatchEvent(new StorageEvent('storage', { key: 'другое-хранилище' }));
    expect(store.shipments().map(({ id }) => id)).toEqual(['RC-DEMO']);

    window.dispatchEvent(new StorageEvent('storage', { key: shipmentsKey }));

    expect(store.shipments()).toEqual([remote]);
  });
});
