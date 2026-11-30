import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionService } from '../modules/auth/services/session.service';
import { Icon } from '../shared/ui/icon';

@Component({
  selector: 'app-owner-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './owner-layout.html',
})
export class OwnerLayout {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected readonly account = this.session.user;
  protected readonly exitError = signal('');
  protected readonly exiting = signal(false);

  protected async exit() {
    if (this.exiting()) return;
    this.exitError.set('');
    this.exiting.set(true);
    try {
      await this.session.signOut();
      await this.router.navigate(['/login'], { replaceUrl: true });
    } catch {
      this.exitError.set('Не удалось выйти. Попробуйте ещё раз.');
    } finally {
      this.exiting.set(false);
    }
  }
}
