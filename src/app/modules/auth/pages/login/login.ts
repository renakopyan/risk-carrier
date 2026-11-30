import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { demoCredentials, SessionService } from '../../services/session.service';
import { apiErrorMessage } from '../../../../shared/api-error';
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
  protected readonly error = signal(
    this.route.snapshot.queryParamMap.has('unavailable') ? 'Сервер RiskCarrier недоступен.' : '',
  );
  protected readonly submitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  protected async signIn(demo = false) {
    if (this.submitting()) return;
    this.error.set('');
    if (demo) this.form.setValue(demoCredentials);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.submitting.set(true);
    try {
      await this.session.signIn(email, password);
      const next = this.route.snapshot.queryParamMap.get('next');
      await this.router.navigateByUrl(
        next && /^\/orders(?:\/[A-Z0-9-]+|\/new)?$/.test(next) ? next : '/orders',
        { replaceUrl: true },
      );
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Не удалось войти. Проверьте подключение к серверу.'));
    } finally {
      this.submitting.set(false);
    }
  }
}
