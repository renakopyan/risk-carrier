import {
  expectedOfferCount,
  normalizeCargo,
  offersFor,
  validateCargo,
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

  it('показывает отклики по мере поступления и сортирует по возрастанию риска', () => {
    expect(offersFor(shipment, 2_999)).toEqual([]);
    expect(offersFor(shipment, 7_000).map((offer) => offer.level)).toEqual(['low', 'high']);
    const offers = offersFor(shipment, 12_000);
    expect(offers.map((offer) => offer.level)).toEqual(['low', 'medium', 'high']);
    expect(offers[2]?.price).toBeLessThan(offers[0]!.price);
  });

  it('не добавляет поздние отклики после выбора', () => {
    const selected = { ...shipment, selected: { offerId: 'trail', at: 3_000 } };
    expect(offersFor(selected, 20_000).map((offer) => offer.id)).toEqual(['trail']);
  });

  it('оставляет отклики в пределах срока и считает только те, которые могут поступить', () => {
    const withinTwoDays = { ...shipment, maxDeliveryDays: 2 };
    expect(expectedOfferCount(withinTwoDays)).toBe(1);
    expect(offersFor(withinTwoDays, 2_999)).toEqual([]);
    expect(offersFor(withinTwoDays, 12_000)).toMatchObject([{ id: 'trail', deliveryDays: 2 }]);

    const withinOneDay = { ...shipment, maxDeliveryDays: 1 };
    expect(expectedOfferCount(withinOneDay)).toBe(0);
    expect(offersFor(withinOneDay, 12_000)).toEqual([]);
  });

  it('меняет выдачу при смене типа груза и одновременно учитывает срок', () => {
    const general: Shipment = { ...shipment, cargoType: 'general', maxDeliveryDays: 4 };
    const perishable: Shipment = { ...general, cargoType: 'perishable' };

    expect(expectedOfferCount(general)).toBe(3);
    expect(offersFor(general, 12_000)).toHaveLength(3);
    expect(expectedOfferCount(perishable)).toBe(1);
    expect(offersFor(perishable, 11_999)).toEqual([]);
    expect(offersFor(perishable, 12_000).map((offer) => offer.id)).toEqual(['vector']);

    const shorterDeadline = { ...perishable, maxDeliveryDays: 2 };
    expect(expectedOfferCount(shorterDeadline)).toBe(0);
    expect(offersFor(shorterDeadline, 12_000)).toEqual([]);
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
