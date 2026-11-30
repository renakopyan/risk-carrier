import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { OfferCard } from '../../components/offer-card/offer-card';
import { ShipmentStore } from '../../services/shipment-store';
import { cargoTypeLabels, formatMoney, type Offer } from '../../services/shipments';
import { apiErrorMessage } from '../../../../shared/api-error';
import { Icon } from '../../../../shared/ui/icon';
import { Modal } from '../../../../shared/ui/modal';

const sortLabels = {
  risk: 'Сначала с меньшим риском',
  price: 'Сначала дешевле',
};

type SortOrder = keyof typeof sortLabels;

const offerRefreshDelayMs = 5_000;

@Component({
  imports: [RouterLink, Icon, Modal, OfferCard],
  templateUrl: './order-details.html',
  styleUrl: './order-details.css',
  host: { '(document:pointerdown)': 'dismissSortMenuOutside($event.target)' },
})
export class OrderDetailsPage {
  private readonly injector = inject(Injector);
  private readonly store = inject(ShipmentStore);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });
  private readonly sortDropdown = viewChild<ElementRef<HTMLElement>>('sortDropdown');
  private readonly detail = rxResource({
    params: () => this.params().get('id') ?? undefined,
    stream: ({ params: id }) => this.store.getShipment(id),
  });
  protected readonly row = computed(() => (this.detail.hasValue() ? this.detail.value() : null));
  protected readonly sortLabels = sortLabels;
  protected readonly sortOptions: SortOrder[] = ['risk', 'price'];
  protected readonly sortOrder = signal<SortOrder>('risk');
  protected readonly sortMenuOpen = signal(false);
  protected readonly sortedOffers = computed(() => {
    const offers = this.row()?.offers ?? [];
    return this.sortOrder() === 'price' ? [...offers].sort((a, b) => a.price - b.price) : offers;
  });
  protected readonly selection = signal<Offer | null>(null);
  protected readonly deletingShipmentId = signal<string | null>(null);
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly hasLoaded = computed(() => !this.detail.isLoading());
  protected readonly loadError = computed(() => {
    const error = this.detail.error();
    return error ? apiErrorMessage(error.cause ?? error, 'Не удалось загрузить груз.') : '';
  });
  protected readonly money = formatMoney;
  protected readonly cargoTypeLabels = cargoTypeLabels;

  constructor() {
    effect((onCleanup) => {
      const row = this.row();
      if (
        !row ||
        this.detail.isLoading() ||
        this.saving() ||
        row.shipment.selected ||
        row.offers.length >= row.expectedOffers
      ) {
        return;
      }
      const timer = window.setTimeout(() => this.detail.reload(), offerRefreshDelayMs);
      onCleanup(() => window.clearTimeout(timer));
    });
  }

  protected toggleSortMenu(menu: HTMLElement) {
    if (this.sortMenuOpen()) {
      this.sortMenuOpen.set(false);
      return;
    }
    this.openSortMenu(menu, this.sortOptions.indexOf(this.sortOrder()));
  }

  protected handleSortTriggerKey(event: KeyboardEvent, menu: HTMLElement) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.openSortMenu(menu, event.key === 'ArrowDown' ? 0 : this.sortOptions.length - 1);
    }
  }

  protected handleSortMenuKey(event: KeyboardEvent, menu: HTMLElement, trigger: HTMLButtonElement) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.sortMenuOpen.set(false);
      trigger.focus();
      return;
    }
    if (event.key === 'Tab') {
      this.sortMenuOpen.set(false);
      return;
    }

    const items = [...menu.querySelectorAll<HTMLButtonElement>('button')];
    const current = items.findIndex((item) => item === event.target);
    const last = items.length - 1;
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = current === last ? 0 : current + 1;
        break;
      case 'ArrowUp':
        next = current <= 0 ? last : current - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  }

  protected selectSortOrder(order: SortOrder, trigger: HTMLButtonElement) {
    this.sortOrder.set(order);
    this.sortMenuOpen.set(false);
    trigger.focus();
  }

  protected dismissSortMenuOutside(target: EventTarget | null) {
    if (
      this.sortMenuOpen() &&
      (!(target instanceof Node) || !this.sortDropdown()?.nativeElement.contains(target))
    ) {
      this.sortMenuOpen.set(false);
    }
  }

  private openSortMenu(menu: HTMLElement, index: number) {
    this.sortMenuOpen.set(true);
    afterNextRender(() => menu.querySelectorAll<HTMLButtonElement>('button')[index]?.focus(), {
      injector: this.injector,
    });
  }

  protected choose(offer: Offer) {
    this.error.set('');
    this.selection.set(offer);
  }

  protected async confirm(offer: Offer) {
    const row = this.row();
    if (!row || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      const updated = await this.store.select(row.shipment.id, offer.id);
      if (this.params().get('id') === updated.shipment.id) this.detail.set(updated);
    } catch (error) {
      if (this.params().get('id') === row.shipment.id) {
        this.error.set(apiErrorMessage(error, 'Не удалось сохранить выбор перевозчика.'));
        this.detail.reload();
      }
    } finally {
      this.selection.set(null);
      this.saving.set(false);
    }
  }

  protected cancelDeletion(trigger: HTMLButtonElement) {
    this.deletingShipmentId.set(null);
    afterNextRender(() => trigger.focus(), { injector: this.injector });
  }

  protected async confirmDeletion(shipmentId: string) {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    try {
      await this.store.remove(shipmentId);
      this.deletingShipmentId.set(null);
      await this.router.navigate(['/orders'], { replaceUrl: true });
    } catch (error) {
      this.deletingShipmentId.set(null);
      this.error.set(apiErrorMessage(error, 'Не удалось удалить груз.'));
    } finally {
      this.saving.set(false);
    }
  }
}
