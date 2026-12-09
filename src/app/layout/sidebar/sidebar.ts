import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Icon, IconName } from '../../shared/components/icon/icon';

interface NavItem {
  label: string;
  icon: IconName;
  route: string;
  adminOnly?: boolean;
  superAdminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
  { label: 'Documents', icon: 'documents', route: '/documents' },
  { label: 'Assistant', icon: 'chat', route: '/chat' },
  { label: 'Team', icon: 'users', route: '/team', adminOnly: true },
  { label: 'API Keys', icon: 'api-keys', route: '/api-keys', adminOnly: true },
  { label: 'Analytics', icon: 'analytics', route: '/analytics', adminOnly: true },
  { label: 'Platform', icon: 'admin', route: '/platform', superAdminOnly: true }
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss'
})
export class Sidebar {
  private readonly auth = inject(AuthService);
  readonly collapsed = input(false);

  readonly currentUser = this.auth.currentUser;

  get visibleItems(): NavItem[] {
    return NAV_ITEMS.filter((item) => {
      if (item.superAdminOnly) return this.auth.isSuperAdmin();
      if (item.adminOnly) return this.auth.isAdmin();
      return true;
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
