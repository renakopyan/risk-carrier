import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { demoAccount, SessionService } from '../../services/session.service';
import { Icon } from '../../../../shared/ui/icon';

@Component({
  imports: [ReactiveFormsModule, Icon],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class LoginPage {
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected signIn(demo = false) {
    this.error.set('');
    if (demo) this.form.setValue({ email: demoAccount.email, password: demoAccount.password });
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    if (!this.session.signIn(email, password)) {
      this.error.set('Проверьте электронную почту и пароль.');
      return;
    }
    const next = this.route.snapshot.queryParamMap.get('next');
    void this.router.navigateByUrl(
      next && /^\/orders(?:\/[A-Z0-9-]+|\/new)?$/.test(next) ? next : '/orders',
      { replaceUrl: true },
    );
  }
}
