import { importShipments } from './import-shipments';

const legacyKey = 'riskcarrier:angular:db:v1';
const createdAt = '2026-11-29T12:00:00Z';
const order = {
  id: 'Z-OWNER',
  createdBy: 'u-logist',
  createdAt,
  from: 'Пермь',
  to: 'Казань',
  cargo: 'Мебель',
  weightT: 7,
  targetPrice: 85_000,
};

describe('Импорт старых грузов', () => {
  beforeEach(() => {
    localStorage.removeItem(legacyKey);
  });

  afterEach(() => {
    localStorage.removeItem(legacyKey);
  });

  it('возвращает пустой список, если старых записей нет', () => {
    expect(importShipments()).toEqual([]);
  });

  it.each(['повреждённый JSON', '{"orders":[]}'])('пропускает непригодные данные: %s', (stored) => {
    localStorage.setItem(legacyKey, stored);

    expect(importShipments()).toEqual([]);
  });

  it('переносит только пользовательские грузы владельца и пропускает старые демозаявки', () => {
    localStorage.setItem(
      legacyKey,
      JSON.stringify({
        orders: [
          order,
          { ...order, id: 'Z-OTHER', createdBy: 'u-other' },
          { ...order, id: 'Z-202611-101' },
          { ...order, id: 'Z-202608-090' },
        ],
        offers: [],
        carriers: [],
      }),
    );

    expect(importShipments()).toMatchObject([
      {
        id: order.id,
        cargo: order.cargo,
        publishedAt: Date.parse(createdAt),
        importedOffers: [],
      },
    ]);
  });

  it('переносит выбранный отклик, оценки и сведения о перевозчиках', () => {
    const firstResponse = '2026-11-29T12:00:05Z';
    const lastResponse = '2026-11-29T12:00:10Z';
    localStorage.setItem(
      legacyKey,
      JSON.stringify({
        orders: [{ ...order, selectedOfferId: 'offer-chosen' }],
        offers: [
          {
            id: 'offer-chosen',
            orderId: order.id,
            carrierId: 'carrier-1',
            price: 70_000,
            createdAt: firstResponse,
            risk: {
              probability: 0.126,
              level: 'low',
              factors: [
                { label: 'Возраст компании', value: '3 года' },
                { label: 'Претензии', value: 'нет' },
                { label: 'Реестр', value: 'да' },
                { label: 'Ставка', value: 'ниже бюджета' },
              ],
            },
          },
          {
            id: 'offer-without-risk',
            orderId: order.id,
            carrierId: 'unknown',
            price: 75_000,
            createdAt: lastResponse,
          },
          {
            id: 'unrelated-offer',
            orderId: 'another-order',
            carrierId: 'carrier-1',
            price: 80_000,
            createdAt: lastResponse,
          },
        ],
        carriers: [{ id: 'carrier-1', name: 'Учебный перевозчик' }],
      }),
    );

    expect(importShipments()).toMatchObject([
      {
        id: order.id,
        selected: { offerId: 'offer-chosen', at: Date.parse(lastResponse) },
        importedOffers: [
          {
            id: 'offer-chosen',
            carrier: 'Учебный перевозчик',
            price: 70_000,
            receivedAt: Date.parse(firstResponse),
            risk: 13,
            level: 'low',
            factors: ['Возраст компании — 3 года', 'Претензии — нет', 'Реестр — да'],
          },
          {
            id: 'offer-without-risk',
            carrier: 'Перевозчик',
            price: 75_000,
            risk: null,
            level: null,
            factors: ['Для этого отклика сохранённой оценки нет.'],
          },
        ],
      },
    ]);
  });
});
