import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { extractErrorMessage } from '../../core/http/error.util';
import { Role, UserResponse } from '../../core/models';
import { ToastService } from '../../core/services/toast.service';
import { UserService } from '../../core/services/user.service';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-team',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './team.html',
  styleUrl: './team.scss'
})
export class Team implements OnInit {
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);

  readonly loading = signal(true);
  readonly users = signal<UserResponse[]>([]);
  readonly modalOpen = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly roles: Role[] = ['ADMIN', 'MEMBER'];

  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    role: new FormControl<Role>('MEMBER', { nonNullable: true, validators: [Validators.required] }),
    temporaryPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)]
    })
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.userService.list().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openModal(): void {
    this.form.reset({ email: '', role: 'MEMBER', temporaryPassword: '' });
    this.errorMessage.set(null);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    this.modalOpen.set(false);
  }

  submit(): void {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    this.userService.invite(this.form.getRawValue()).subscribe({
      next: (user) => {
        this.users.update((list) => [...list, user]);
        this.submitting.set(false);
        this.modalOpen.set(false);
        this.toast.success(`${user.email} has been invited.`);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(extractErrorMessage(err, 'Could not invite this user.'));
      }
    });
  }
}
