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

type Carrier = {
  id: string;
  name: string;
  supportedCargoTypes: CargoType[];
  monthsInBusiness: number;
  claims: number;
  inRegistry: boolean;
  rateRatio: number;
  deliveryDays: number;
};

const carriers: Carrier[] = [
  {
    id: 'trail',
    name: 'Тралмакс Логистик',
    supportedCargoTypes: ['general', 'fragile'],
    monthsInBusiness: 96,
    claims: 0,
    inRegistry: true,
    rateRatio: 0.96,
    deliveryDays: 2,
  },
  {
    id: 'turn',
    name: 'Грузоворот-77',
    supportedCargoTypes: ['general', 'oversized'],
    monthsInBusiness: 4,
    claims: 3,
    inRegistry: false,
    rateRatio: 0.76,
    deliveryDays: 4,
  },
  {
    id: 'vector',
    name: 'Вектор Грузлайн',
    supportedCargoTypes: ['general', 'fragile', 'perishable'],
    monthsInBusiness: 29,
    claims: 2,
    inRegistry: true,
    rateRatio: 1.07,
    deliveryDays: 3,
  },
];

const demoOfferLimit = 5;
const demoOfferIntervalMs = 5_000;
const expressTerms = {
  supportedCargoTypes: Object.keys(cargoTypeLabels) as CargoType[],
  deliveryDays: 1,
};

const expressCarriers: Carrier[] = [
  {
    ...expressTerms,
    id: 'relief',
    name: 'Рельеф Карго',
    monthsInBusiness: 72,
    claims: 0,
    inRegistry: true,
    rateRatio: 1.04,
  },
  {
    ...expressTerms,
    id: 'meridian',
    name: 'Меридиан Рейс',
    monthsInBusiness: 48,
    claims: 1,
    inRegistry: true,
    rateRatio: 0.99,
  },
  {
    ...expressTerms,
    id: 'orbita',
    name: 'Орбита Фрахт',
    monthsInBusiness: 10,
    claims: 1,
    inRegistry: true,
    rateRatio: 0.91,
  },
  {
    ...expressTerms,
    id: 'cascade',
    name: 'Каскад Рейс',
    monthsInBusiness: 5,
    claims: 2,
    inRegistry: false,
    rateRatio: 0.81,
  },
  {
    ...expressTerms,
    id: 'polus',
    name: 'Полюс Транзит',
    monthsInBusiness: 16,
    claims: 2,
    inRegistry: false,
    rateRatio: 0.86,
  },
];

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

function matchesDeliveryDeadline(maxDeliveryDays: number | undefined) {
  return ({ deliveryDays }: Pick<Offer, 'deliveryDays'>) =>
    maxDeliveryDays === undefined ||
    (deliveryDays !== undefined && deliveryDays <= maxDeliveryDays);
}

function demoCarriers({ cargoType, maxDeliveryDays, selected }: Shipment) {
  const eligible = [
    ...carriers.filter(
      (carrier) => cargoType === undefined || carrier.supportedCargoTypes.includes(cargoType),
    ),
    ...expressCarriers,
  ].filter(matchesDeliveryDeadline(maxDeliveryDays));
  const scheduled = eligible.slice(0, demoOfferLimit);
  if (selected && !scheduled.some(({ id }) => id === selected.offerId)) {
    const previous = eligible.find(({ id }) => id === selected.offerId);
    if (previous) scheduled[scheduled.length - 1] = previous;
  }
  return scheduled;
}

export function offersFor(shipment: Shipment, now: number): Offer[] {
  const until = shipment.selected?.at ?? now;
  const offers = shipment.importedOffers?.length
    ? shipment.importedOffers.filter(matchesDeliveryDeadline(shipment.maxDeliveryDays))
    : demoCarriers(shipment).map((carrier, index) => {
        const price = Math.round(shipment.targetPrice * carrier.rateRatio);
        const rules: [points: number, label: string, applies: boolean][] = [
          [20, 'Компания работает меньше года', carrier.monthsInBusiness < 12],
          [20, 'Перевозчика нет в учебном реестре', !carrier.inRegistry],
          [
            carrier.claims * 12,
            'Претензии за последний год — ' + carrier.claims,
            carrier.claims > 0,
          ],
          [15, 'Ставка более чем на 15 % ниже бюджета', price < shipment.targetPrice * 0.85],
        ];
        const matched = rules.filter(([, , applies]) => applies);
        const risk = Math.min(100, 8 + matched.reduce((sum, [points]) => sum + points, 0));
        const level: RiskLevel = risk >= 60 ? 'high' : risk >= 25 ? 'medium' : 'low';
        const scheduledAt = shipment.publishedAt + (index + 1) * demoOfferIntervalMs;
        // Сохраняем доступность отклика, выбранного по прежнему расписанию.
        const receivedAt =
          shipment.selected?.offerId === carrier.id
            ? Math.min(scheduledAt, shipment.selected.at)
            : scheduledAt;
        return {
          id: carrier.id,
          carrier: carrier.name,
          price,
          deliveryDays: carrier.deliveryDays,
          receivedAt,
          risk,
          level,
          factors: matched.length
            ? matched.map(([, label]) => label)
            : ['Существенных факторов риска по учебным данным нет.'],
        };
      });

  return offers
    .filter((offer) => offer.receivedAt <= until)
    .sort((a, b) => (a.risk ?? 101) - (b.risk ?? 101) || a.price - b.price);
}

export function expectedOfferCount(shipment: Shipment) {
  return shipment.importedOffers?.length
    ? shipment.importedOffers.filter(matchesDeliveryDeadline(shipment.maxDeliveryDays)).length
    : demoOfferLimit;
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
