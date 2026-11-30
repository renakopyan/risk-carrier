import {
  cargoTypeLabels,
  expectedOfferCount,
  normalizeCargo,
  offersFor,
  validateCargo,
  type CargoType,
  type Shipment,
} from './shipments';

const shipment: Shipment = {
  id: 'RC-ABC',
  from: 'Пермь',
  to: 'Казань',
  cargo: 'Мебель',
  weightT: 7,
  targetPrice: 85_000,
  publishedAt: 0,
};

describe('Грузы и отклики', () => {
  it('выявляет совпадающие города после удаления пробелов', () => {
    const errors = validateCargo(
      normalizeCargo({ ...shipment, to: ' пермь  ', maxDeliveryDays: 4 }),
    );
    expect(errors.to).toBeDefined();
  });

  it('принимает максимальный срок только целым числом от одного дня', () => {
    expect(validateCargo({ ...shipment, maxDeliveryDays: 0 }).maxDeliveryDays).toBeDefined();
    expect(validateCargo({ ...shipment, maxDeliveryDays: 1.5 }).maxDeliveryDays).toBeDefined();
    expect(validateCargo({ ...shipment, maxDeliveryDays: 1 }).maxDeliveryDays).toBeUndefined();
  });

  it('показывает по одному отклику каждые пять секунд и ограничивает их количество', () => {
    expect(expectedOfferCount(shipment)).toBe(5);
    for (let count = 1; count <= 5; count++) {
      const receivedAt = count * 5_000;
      expect(offersFor(shipment, receivedAt - 1)).toHaveLength(count - 1);
      expect(offersFor(shipment, receivedAt)).toHaveLength(count);
    }
    expect(offersFor(shipment, 60_000).map(({ id }) => id)).toEqual([
      'trail',
      'relief',
      'meridian',
      'vector',
      'turn',
    ]);
  });

  it('останавливает поступление откликов после выбора', () => {
    const selected = { ...shipment, selected: { offerId: 'trail', at: 5_000 } };
    expect(offersFor(selected, 60_000)).toEqual(offersFor(shipment, 5_000));
  });

  it('сохраняет отклик, выбранный по прежнему расписанию', () => {
    const selected = { ...shipment, selected: { offerId: 'cascade', at: 1_000 } };
    expect(offersFor(selected, 60_000)).toMatchObject([{ id: 'cascade', receivedAt: 1_000 }]);
  });

  it.each(Object.keys(cargoTypeLabels) as CargoType[])(
    'подбирает пять предложений в пределах срока для типа %s',
    (cargoType) => {
      for (const maxDeliveryDays of [1, 2, 3, 4]) {
        const cargo = { ...shipment, cargoType, maxDeliveryDays };
        const offers = offersFor(cargo, 25_000);
        expect(expectedOfferCount(cargo)).toBe(5);
        expect(offers).toHaveLength(5);
        expect(new Set(offers.map(({ id }) => id)).size).toBe(5);
        expect(offers.every(({ deliveryDays }) => deliveryDays! <= maxDeliveryDays)).toBe(true);
      }
    },
  );

  it('добавляет обычных перевозчиков только для подходящих типов и сроков', () => {
    const oversized: Shipment = { ...shipment, cargoType: 'oversized', maxDeliveryDays: 4 };
    expect(offersFor(oversized, 25_000).map(({ id }) => id)).toContain('turn');

    const short = { ...oversized, maxDeliveryDays: 2 };
    expect(offersFor(short, 25_000).map(({ id }) => id)).not.toContain('turn');
  });

  it('сохраняет импортированные отклики без срока у ранее созданного груза', () => {
    const importedOffer = {
      id: 'legacy',
      carrier: 'Учебный перевозчик',
      price: 85_000,
      receivedAt: 0,
      risk: null,
      level: null,
      factors: [],
    };
    const imported = { ...shipment, importedOffers: [importedOffer] };
    expect(expectedOfferCount(imported)).toBe(1);
    expect(offersFor(imported, 12_000)).toEqual([importedOffer]);
  });
});
