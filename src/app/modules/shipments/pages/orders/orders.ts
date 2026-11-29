import { Component, inject } from '@angular/core';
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
  protected readonly rows = inject(ShipmentStore).rowsWithOffers;
}
