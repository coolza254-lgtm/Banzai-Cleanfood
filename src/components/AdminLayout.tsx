import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BarChart3,
  Calculator,
  ChefHat,
  ClipboardList,
  ExternalLink,
  FolderOpen,
} from 'lucide-react';
import { PwaInstallBanner } from './PwaInstallBanner';

const NAV_ITEMS = [
  { to: '/admin', label: 'ออเดอร์', icon: ClipboardList, end: true },
  { to: '/admin/costing', label: 'คำนวณต้นทุน', icon: Calculator, end: false },
  { to: '/admin/files', label: 'คลังไฟล์', icon: FolderOpen, end: false },
  { to: '/admin/prep', label: 'ครัว & เมนู', icon: ChefHat, end: false },
  { to: '/admin/sales', label: 'ยอดขาย/ตั้งค่า', icon: BarChart3, end: false },
];

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-inner">
          <div className="brand-lockup">
            <img
              src="/brand/logo-green.png"
              alt="Banzai Clean Food Admin"
              className="brand-logo-img"
            />
            <div>
              <div className="brand-title">Banzai หลังบ้าน</div>
              <div className="brand-sub">PWA จัดการร้านคุณ &amp; คุณแม่</div>
            </div>
          </div>

          <nav className="admin-nav-desktop" aria-label="เมนูหลักหลังบ้าน">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </nav>

          <Link to="/" className="btn btn-pink btn-sm" title="ดูหน้าร้านฝั่งลูกค้า">
            <ExternalLink size={15} /> หน้าลูกค้า
          </Link>
        </div>
      </header>

      <main className="admin-container">
        <PwaInstallBanner compact />
        <div style={{ marginBottom: 16 }}>
          <h1 style={{ fontSize: '1.45rem', lineHeight: 1.25 }}>{title}</h1>
          {subtitle && (
            <p style={{ color: 'var(--ink-secondary)', marginTop: 4, fontSize: '0.96rem' }}>
              {subtitle}
            </p>
          )}
        </div>
        {children}
      </main>

      <nav className="admin-bottom-nav" aria-label="เมนูนำทางมือถือ">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `bottom-tab ${isActive ? 'active' : ''}`}
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
