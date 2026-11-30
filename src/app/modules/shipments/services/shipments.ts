export const cargoTypeLabels = {
  general: 'Обычный',
  fragile: 'Хрупкий',
  perishable: 'Скоропортящийся',
  oversized: 'Негабаритный',
} as const;

export type CargoType = keyof typeof cargoTypeLabels;

export type CargoDraft = {
  from: string;
  to: string;
  cargo: string;
  cargoType?: CargoType;
  weightT: number;
  targetPrice: number;
  maxDeliveryDays: number;
};

export type RiskLevel = 'low' | 'medium' | 'high';

export type Offer = {
  id: string;
  carrier: string;
  price: number;
  deliveryDays?: number;
  rating?: number;
  receivedAt: number;
  risk: number | null;
  level: RiskLevel | null;
  factors: string[];
};

export type Shipment = Omit<CargoDraft, 'maxDeliveryDays'> & {
  id: string;
  publishedAt: number;
  maxDeliveryDays?: number;
  selected?: { offerId: string; at: number };
  importedOffers?: Offer[];
};

export const riskLabels: Record<RiskLevel, string> = {
  low: 'Низкий',
  medium: 'Средний',
  high: 'Высокий',
};

export function normalizeCargo(draft: CargoDraft): CargoDraft {
  return {
    ...draft,
    from: draft.from.trim(),
    to: draft.to.trim(),
    cargo: draft.cargo.trim(),
  };
}

export function validateCargo(draft: CargoDraft) {
  const errors: Partial<Record<keyof CargoDraft, string>> = {};
  if (draft.from.length < 2) errors.from = 'Укажите город погрузки.';
  if (draft.to.length < 2) errors.to = 'Укажите город выгрузки.';
  if (
    !errors.from &&
    !errors.to &&
    draft.from.toLocaleLowerCase('ru') === draft.to.toLocaleLowerCase('ru')
  ) {
    errors.to = 'Города погрузки и выгрузки должны отличаться.';
  }
  if (draft.cargo.length < 3) errors.cargo = 'Опишите груз хотя бы тремя символами.';
  if (!draft.cargoType || !Object.hasOwn(cargoTypeLabels, draft.cargoType)) {
    errors.cargoType = 'Выберите тип груза.';
  }
  if (!Number.isFinite(draft.weightT) || draft.weightT <= 0 || draft.weightT > 25) {
    errors.weightT = 'Укажите вес больше 0 и не более 25 т.';
  }
  if (
    !Number.isFinite(draft.targetPrice) ||
    draft.targetPrice < 1000 ||
    draft.targetPrice > 5_000_000
  ) {
    errors.targetPrice = 'Укажите бюджет от 1 000 до 5 000 000 ₽.';
  }
  if (!Number.isSafeInteger(draft.maxDeliveryDays) || draft.maxDeliveryDays < 1) {
    errors.maxDeliveryDays = 'Укажите срок целым числом от 1 дня.';
  }
  return errors;
}

export function formatMoney(value: number) {
  return value.toLocaleString('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  });
}

export function formatDate(value: number) {
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
