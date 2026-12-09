import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './topbar.html',
  styleUrl: './topbar.scss'
})
export class Topbar {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly toggleSidebar = output<void>();
  readonly pageTitle = signal('Overview');
  readonly menuOpen = signal(false);

  readonly currentUser = this.auth.currentUser;

  readonly initials = computed(() => (this.currentUser()?.email ?? '').slice(0, 2).toUpperCase());

  toggleMenu(): void {
    this.menuOpen.update((v) => !v);
  }

  closeMenu(): void {
    this.menuOpen.set(false);
  }

  goToTenantSettings(): void {
    this.closeMenu();
    this.router.navigate(['/settings']);
  }

  logout(): void {
    this.closeMenu();
    this.auth.logout();
  }
}
