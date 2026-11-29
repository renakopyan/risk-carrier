import { normalizeCargo, offersFor, validateCargo, type Shipment } from './shipments';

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
    const errors = validateCargo(normalizeCargo({ ...shipment, to: ' пермь  ' }));
    expect(errors.to).toBeDefined();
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
});
