import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ShipmentStore } from '../../services/shipment-store';
import { normalizeCargo, validateCargo, type CargoDraft } from '../../services/shipments';
import { Icon } from '../../../../shared/ui/icon';

@Component({
  imports: [RouterLink, ReactiveFormsModule, Icon],
  templateUrl: './order-create.html',
  styleUrl: './order-create.css',
})
export class CreateOrderPage {
  private readonly router = inject(Router);
  private readonly store = inject(ShipmentStore);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(FormBuilder);
  protected readonly submitting = signal(false);
  protected readonly errors = signal<Partial<Record<keyof CargoDraft, string>>>({});
  protected readonly form = this.fb.group({
    from: this.fb.nonNullable.control(''),
    to: this.fb.nonNullable.control(''),
    cargo: this.fb.nonNullable.control(''),
    weightT: this.fb.control<number | null>(null),
    targetPrice: this.fb.control<number | null>(null),
    maxDeliveryDays: this.fb.control<number | null>(null),
  });

  protected async submit() {
    if (this.submitting()) return;
    const values = this.form.getRawValue();
    const draft = normalizeCargo({
      ...values,
      weightT: Number(values.weightT),
      targetPrice: Number(values.targetPrice),
      maxDeliveryDays: Number(values.maxDeliveryDays),
    });
    const errors = validateCargo(draft);
    this.errors.set(errors);
    const first = Object.keys(errors)[0];
    if (first) {
      this.element.nativeElement.querySelector<HTMLElement>('#' + first)?.focus();
      return;
    }
    this.submitting.set(true);
    try {
      const shipment = this.store.publish(draft);
      await this.router.navigate(['/orders', shipment.id], { replaceUrl: true });
    } finally {
      this.submitting.set(false);
    }
  }
}
