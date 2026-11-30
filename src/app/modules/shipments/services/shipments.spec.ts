import { normalizeCargo, validateCargo, type Shipment } from './shipments';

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
});
