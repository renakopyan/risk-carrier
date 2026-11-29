import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { demoAccount, SessionService } from '../modules/auth/services/session.service';
import { Icon } from '../shared/ui/icon';

@Component({
  selector: 'app-owner-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  templateUrl: './owner-layout.html',
})
export class OwnerLayout {
  protected readonly account = demoAccount;
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  protected exit() {
    this.session.signOut();
    void this.router.navigate(['/login'], { replaceUrl: true });
  }
}
