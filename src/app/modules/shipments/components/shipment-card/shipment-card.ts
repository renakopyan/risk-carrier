import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../../../shared/ui/icon';
import { cargoTypeLabels, formatDate, formatMoney, type Shipment } from '../../services/shipments';

@Component({
  selector: 'rc-shipment-card',
  imports: [RouterLink, Icon],
  templateUrl: './shipment-card.html',
  styleUrl: './shipment-card.css',
})
export class ShipmentCard {
  readonly shipment = input.required<Shipment>();
  readonly offerCount = input.required<number>();
  readonly hasEligibleOffers = input.required<boolean>();
  protected readonly cargoTypeLabels = cargoTypeLabels;
  protected readonly money = formatMoney;
  protected readonly date = formatDate;
}
