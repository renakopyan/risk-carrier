import { afterNextRender, Component, ElementRef, inject, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'rc-modal',
  imports: [Icon],
  template: `
    <dialog aria-labelledby="modal-title" (cancel)="onCancel($event)">
      <div class="modal-heading">
        <h2 id="modal-title">{{ title() }}</h2>
        <button type="button" class="icon-button" aria-label="Закрыть" (click)="dismiss.emit()">
          <rc-icon name="close" />
        </button>
      </div>
      <ng-content />
    </dialog>
  `,
})
export class Modal {
  readonly title = input.required<string>();
  readonly dismiss = output<void>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef);
    afterNextRender(() => host.nativeElement.querySelector('dialog')?.showModal());
  }

  protected onCancel(event: Event) {
    event.preventDefault();
    this.dismiss.emit();
  }
}
