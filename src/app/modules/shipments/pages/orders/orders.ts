import { Component, DestroyRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShipmentCard } from '../../components/shipment-card/shipment-card';
import { ShipmentStore } from '../../services/shipment-store';
import { Icon } from '../../../../shared/ui/icon';

@Component({
  imports: [RouterLink, Icon, ShipmentCard],
  templateUrl: './orders.html',
  styleUrl: './orders.css',
})
export class OrdersPage {
  private readonly store = inject(ShipmentStore);
  protected readonly rows = this.store.rowsWithOffers;
  protected readonly hasLoaded = this.store.hasLoaded;
  protected readonly loadError = this.store.loadError;
  protected readonly importError = this.store.importError;

  constructor() {
    this.store.watch(inject(DestroyRef));
  }
}
