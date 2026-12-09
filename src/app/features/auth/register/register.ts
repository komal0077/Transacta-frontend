import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { extractErrorMessage } from '../../../core/http/error.util';
import { Icon } from '../../../shared/components/icon/icon';
import { SplashScreen } from '../../../shared/components/splash-screen/splash-screen';

// Matches the splash screen's own CSS timing (letters finish animating in,
// then a short hold) so navigation lands right as the splash fades out.
const SPLASH_DURATION_MS = 2000;

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, Icon, SplashScreen],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
  styleUrl: '../login/login.scss'
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal(false);
  readonly showSplash = signal(false);

  readonly form = new FormGroup({
    companyName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(150)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email, Validators.maxLength(200)] }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8), Validators.maxLength(72)]
    })
  });

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set(null);

    const { companyName, email, password } = this.form.getRawValue();

    this.auth.register({ companyName, email, password }).subscribe({
      next: () => {
        this.auth.login({ email, password }).subscribe({
          next: () => {
            this.loading.set(false);
            this.showSplash.set(true);
            setTimeout(() => this.router.navigate(['/dashboard']), SPLASH_DURATION_MS);
          },
          error: () => {
            this.loading.set(false);
            this.router.navigate(['/login']);
          }
        });
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(extractErrorMessage(err, 'Could not create your workspace.'));
      }
    });
  }
}
