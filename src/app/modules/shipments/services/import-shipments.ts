import type { CargoDraft, Offer, Shipment } from './shipments';
import { safeStorage } from '../../../shared/storage/safe-storage';

export function readBrowserShipments(): Shipment[] {
  try {
    const saved = JSON.parse(safeStorage.get('riskcarrier:shipper:shipments:v1') ?? 'null');
    if (Array.isArray(saved)) return saved.filter((shipment) => shipment.id !== 'RC-DEMO');
  } catch {
    // Try the previous storage format.
  }
  return importShipments();
}

type OldOrder = Omit<CargoDraft, 'maxDeliveryDays'> & {
  id: string;
  createdAt: string;
  createdBy: string;
  selectedOfferId?: string;
};
type OldOffer = {
  id: string;
  orderId: string;
  carrierId: string;
  price: number;
  createdAt: string;
  risk?: {
    probability: number;
    level: Offer['level'];
    factors: { label: string; value: string }[];
  };
};

const seededNovemberOrders = new Set([
  'Z-202611-101',
  'Z-202611-102',
  'Z-202611-103',
  'Z-202611-104',
  'Z-202611-105',
]);
const seededHistory = /^Z-2026(?:05|06|07|08|09|10)-0(?:0[1-9]|[1-8]\d|90)$/;

function importShipments(): Shipment[] {
  try {
    const db = JSON.parse(safeStorage.get('riskcarrier:angular:db:v1') ?? 'null') as {
      orders: OldOrder[];
      offers: OldOffer[];
      carriers: { id: string; name: string }[];
    } | null;
    if (!db?.orders || !db.offers || !db.carriers) return [];
    const names = new Map(db.carriers.map((carrier) => [carrier.id, carrier.name]));
    return db.orders
      .filter(
        (order) =>
          order.createdBy === 'u-logist' &&
          !seededHistory.test(order.id) &&
          !seededNovemberOrders.has(order.id),
      )
      .map((order) => {
        const publishedAt = Date.parse(order.createdAt);
        const offers: Offer[] = db.offers
          .filter((offer) => offer.orderId === order.id)
          .map((offer) => ({
            id: offer.id,
            carrier: names.get(offer.carrierId) ?? 'Перевозчик',
            price: offer.price,
            receivedAt: Date.parse(offer.createdAt),
            risk: offer.risk ? Math.round(offer.risk.probability * 100) : null,
            level: offer.risk?.level ?? null,
            factors: offer.risk?.factors
              .slice(0, 3)
              .map((factor) => factor.label + ' — ' + factor.value) ?? [
              'Для этого отклика сохранённой оценки нет.',
            ],
          }));
        const selected = offers.find((offer) => offer.id === order.selectedOfferId);
        return {
          id: order.id,
          from: order.from,
          to: order.to,
          cargo: order.cargo,
          weightT: order.weightT,
          targetPrice: order.targetPrice,
          publishedAt,
          importedOffers: offers,
          selected: selected
            ? {
                offerId: selected.id,
                at: Math.max(publishedAt, ...offers.map((offer) => offer.receivedAt)),
              }
            : undefined,
        };
      });
  } catch {
    return [];
  }
}
