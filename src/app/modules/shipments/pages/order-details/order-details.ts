import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OfferCard } from '../../components/offer-card/offer-card';
import { ShipmentStore } from '../../services/shipment-store';
import { expectedOfferCount, formatMoney, type Offer } from '../../services/shipments';
import { Icon } from '../../../../shared/ui/icon';
import { Modal } from '../../../../shared/ui/modal';

@Component({
  imports: [RouterLink, Icon, Modal, OfferCard],
  templateUrl: './order-details.html',
  styleUrl: './order-details.css',
})
export class OrderDetailsPage {
  private readonly store = inject(ShipmentStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  protected readonly row = computed(() =>
    this.store.rowsWithOffers().find(({ shipment }) => shipment.id === this.params().get('id')),
  );
  protected readonly selection = signal<Offer | null>(null);
  protected readonly error = signal('');
  protected readonly money = formatMoney;
  protected readonly total = expectedOfferCount;

  protected choose(offer: Offer) {
    this.error.set('');
    this.selection.set(offer);
  }

  protected confirm(offer: Offer) {
    const row = this.row();
    this.selection.set(null);
    if (!row || !this.store.select(row.shipment.id, offer.id)) {
      this.error.set('Этот отклик уже недоступен для выбора.');
    }
  }
}
