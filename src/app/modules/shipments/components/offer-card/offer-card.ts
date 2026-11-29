import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../../../../shared/ui/icon';
import { formatMoney, riskLabels, type Offer } from '../../services/shipments';

@Component({
  selector: 'rc-offer-card',
  imports: [Icon],
  templateUrl: './offer-card.html',
  styleUrl: './offer-card.css',
})
export class OfferCard {
  readonly proposal = input.required<Offer>();
  readonly selectedOfferId = input<string>();
  readonly chooseOffer = output<Offer>();

  protected readonly selected = computed(() => this.selectedOfferId() === this.proposal().id);
  protected readonly money = formatMoney;
  protected readonly labels = riskLabels;
}
