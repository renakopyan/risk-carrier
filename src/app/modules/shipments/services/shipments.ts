export type CargoDraft = {
  from: string;
  to: string;
  cargo: string;
  weightT: number;
  targetPrice: number;
};

export type RiskLevel = 'low' | 'medium' | 'high';

export type Offer = {
  id: string;
  carrier: string;
  price: number;
  receivedAt: number;
  risk: number | null;
  level: RiskLevel | null;
  factors: string[];
};

export type Shipment = CargoDraft & {
  id: string;
  publishedAt: number;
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
  monthsInBusiness: number;
  claims: number;
  inRegistry: boolean;
  rateRatio: number;
  delayMs: number;
};

const carriers: Carrier[] = [
  {
    id: 'trail',
    name: 'Тралмакс Логистик',
    monthsInBusiness: 96,
    claims: 0,
    inRegistry: true,
    rateRatio: 0.96,
    delayMs: 3000,
  },
  {
    id: 'turn',
    name: 'Грузоворот-77',
    monthsInBusiness: 4,
    claims: 3,
    inRegistry: false,
    rateRatio: 0.76,
    delayMs: 7000,
  },
  {
    id: 'vector',
    name: 'Вектор Грузлайн',
    monthsInBusiness: 29,
    claims: 2,
    inRegistry: true,
    rateRatio: 1.07,
    delayMs: 12000,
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
  return errors;
}

export function offersFor(shipment: Shipment, now: number): Offer[] {
  const until = shipment.selected?.at ?? now;
  const offers = shipment.importedOffers?.length
    ? shipment.importedOffers
    : carriers.map((carrier) => {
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
        return {
          id: carrier.id,
          carrier: carrier.name,
          price,
          receivedAt: shipment.publishedAt + carrier.delayMs,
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
  return shipment.importedOffers?.length || carriers.length;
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
