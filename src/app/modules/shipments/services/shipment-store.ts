import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../shared/api-error';
import { readBrowserShipments } from './import-shipments';
import type { CargoDraft, Offer, Shipment } from './shipments';

export type ShipmentRow = {
  shipment: Shipment;
  offers: Offer[];
  expectedOffers: number;
};

const api = '/api/shipments';

@Injectable({ providedIn: 'root' })
export class ShipmentStore {
  private readonly http = inject(HttpClient);
  private readonly rows = signal<ShipmentRow[]>([]);
  private readonly loaded = signal(false);
  private readonly error = signal('');
  private readonly failedImport = signal('');
  private refreshRequest?: Promise<void>;
  private imported = false;
  private revision = 0;

  readonly rowsWithOffers = this.rows.asReadonly();
  readonly hasLoaded = this.loaded.asReadonly();
  readonly loadError = this.error.asReadonly();
  readonly importError = this.failedImport.asReadonly();

  watch(destroyRef: DestroyRef) {
    void this.refresh();
    const timer = window.setInterval(() => void this.refresh(), 1000);
    destroyRef.onDestroy(() => window.clearInterval(timer));
  }

  async publish(draft: CargoDraft): Promise<Shipment> {
    const row = await firstValueFrom(this.http.post<ShipmentRow>(api, draft));
    this.upsert(row);
    return row.shipment;
  }

  async select(shipmentId: string, offerId: string) {
    try {
      const row = await firstValueFrom(
        this.http.put<ShipmentRow>(this.url(shipmentId) + '/selection', { offerId }),
      );
      this.upsert(row);
    } catch (error) {
      void this.refresh();
      throw error;
    }
  }

  async remove(shipmentId: string) {
    await firstValueFrom(this.http.delete<void>(this.url(shipmentId)));
    this.revision++;
    this.rows.update((rows) => rows.filter(({ shipment }) => shipment.id !== shipmentId));
  }

  private refresh() {
    this.refreshRequest ??= this.load().finally(() => {
      this.refreshRequest = undefined;
    });
    return this.refreshRequest;
  }

  private async load() {
    const revision = this.revision;
    try {
      if (!this.imported) await this.importBrowserShipments();
      const rows = await firstValueFrom(this.http.get<ShipmentRow[]>(api));
      if (revision === this.revision) {
        this.rows.set(rows);
        this.loaded.set(true);
      }
      this.error.set('');
    } catch (error) {
      this.error.set(
        apiErrorMessage(error, 'Не удалось загрузить грузы. Проверьте подключение к серверу.'),
      );
    }
  }

  private async importBrowserShipments() {
    if (this.imported) return;
    const shipments = readBrowserShipments();
    if (!shipments.length) {
      this.imported = true;
      return;
    }
    try {
      await firstValueFrom(this.http.post<void>(api + '/import', { shipments }));
      this.imported = true;
      this.failedImport.set('');
    } catch (error) {
      this.imported = error instanceof HttpErrorResponse && error.status === 400;
      this.failedImport.set(apiErrorMessage(error, 'Не удалось перенести грузы из браузера.'));
    }
  }

  private upsert(row: ShipmentRow) {
    this.revision++;
    this.rows.update((rows) => {
      const index = rows.findIndex(({ shipment }) => shipment.id === row.shipment.id);
      if (index === -1) return [row, ...rows];
      const next = rows.slice();
      next[index] = row;
      return next;
    });
  }

  private url(shipmentId: string) {
    return api + '/' + encodeURIComponent(shipmentId);
  }
}
