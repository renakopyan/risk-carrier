import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { importShipments } from './import-shipments';
import {
  expectedOfferCount,
  normalizeCargo,
  offersFor,
  validateCargo,
  type CargoDraft,
  type Shipment,
} from './shipments';
import { safeStorage } from '../../../shared/storage/safe-storage';

const key = 'riskcarrier:shipper:shipments:v1';
const example: Shipment = {
  id: 'RC-DEMO',
  from: 'Санкт-Петербург',
  to: 'Москва',
  cargo: 'Бытовая химия на паллетах',
  cargoType: 'general',
  weightT: 12,
  targetPrice: 85_000,
  maxDeliveryDays: 4,
  publishedAt: Date.now() - 60 * 60_000,
};

function load(): Shipment[] {
  try {
    const previous = JSON.parse(safeStorage.get(key) ?? 'null');
    if (Array.isArray(previous)) return previous as Shipment[];
  } catch {
    // В новом хранилище нет читаемых данных.
  }
  const rows = [...importShipments(), example];
  safeStorage.set(key, JSON.stringify(rows));
  return rows;
}

@Injectable({ providedIn: 'root' })
export class ShipmentStore {
  private readonly rows = signal(load());
  private readonly now = signal(Date.now());
  readonly shipments = this.rows.asReadonly();
  readonly rowsWithOffers = computed(() =>
    this.shipments().map((shipment) => ({
      shipment,
      offers: offersFor(shipment, this.now()),
      expectedOffers: expectedOfferCount(shipment),
    })),
  );

  constructor() {
    const refresh = () => this.rows.set(load());
    const sync = (event: StorageEvent) => {
      if (event.key === key) refresh();
    };
    const tick = window.setInterval(() => this.now.set(Date.now()), 1000);
    window.addEventListener('storage', sync);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('storage', sync);
      window.clearInterval(tick);
    });
  }

  publish(input: CargoDraft): Shipment {
    const draft = normalizeCargo(input);
    if (Object.keys(validateCargo(draft)).length) throw new Error('Проверьте поля груза.');
    const publishedAt = Date.now();
    const id = 'RC-' + crypto.randomUUID().slice(0, 8).toUpperCase();
    const shipment = { ...draft, id, publishedAt };
    this.now.set(publishedAt);
    this.save([shipment, ...load()]);
    return shipment;
  }

  select(shipmentId: string, offerId: string) {
    const shipments = load();
    const shipment = shipments.find((row) => row.id === shipmentId);
    const at = Date.now();
    if (
      !shipment ||
      shipment.selected ||
      !offersFor(shipment, at).some((offer) => offer.id === offerId)
    ) {
      this.rows.set(shipments);
      return false;
    }
    this.now.set(at);
    this.save(
      shipments.map((row) => (row.id === shipmentId ? { ...row, selected: { offerId, at } } : row)),
    );
    return true;
  }

  remove(shipmentId: string) {
    this.save(load().filter((shipment) => shipment.id !== shipmentId));
  }

  private save(shipments: Shipment[]) {
    safeStorage.set(key, JSON.stringify(shipments));
    this.rows.set(shipments);
  }
}
