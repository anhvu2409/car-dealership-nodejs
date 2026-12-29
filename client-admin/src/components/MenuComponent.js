import { useContext, useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import MyContext from '../contexts/MyContext';
import Display, { tr } from './Display';

import './workspace.css';

const groups = [
  [
    tr('Kinh doanh', 'Sales'),
    [
      ['home', tr('Tổng quan', 'Overview'), 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
      ['order', tr('Đơn hàng', 'Orders'), 'M5 4h14v17l-4-2-3 2-3-2-4 2zM9 9h6m-6 4h6'],
      ['ops/holds', tr('Giữ xe', 'Reservations'), 'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16m-11 4 2 2 4-4', 1],
      [
        'ops/vouchers',
        tr('Mã giảm giá', 'Vouchers'),
        'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM10 15l4-6',
        1,
      ],
    ],
  ],
  [
    tr('Kho xe', 'Inventory'),
    [
      [
        'product',
        tr('Danh sách xe', 'Vehicles'),
        'M3 10l3-6h12l3 6 M3 10h18v8H3z M5 18v2m14-2v2M6 14h2m8 0h2',
        1,
      ],
      ['ops/fleet', tr('Hồ sơ xe và VIN', 'Specs & VIN'), 'M3 8l9-5 9 5v13H3zM7 21V11h10v10M7 15h10', 1],
      ['category', tr('Danh mục', 'Categories'), 'M3 5h7l2 2h9v13H3z', 1],
    ],
  ],
  [
    tr('Khách hàng', 'Customers'),
    [
      ['customer', tr('Tài khoản', 'Accounts'), 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 6 0 1 1 16 0'],
      ['inquiries', tr('Yêu cầu', 'Inquiries'), 'M4 5h16v14H4zM4 13h5l2 2h2l2-2h5'],
      ['ops/calendar', tr('Lịch hẹn', 'Appointments'), 'M3 6h18v15H3zM8 3v6m8-6v6M3 11h18M7 15h2m3 0h2'],
      ['ops/crm', tr('Chăm sóc khách', 'CRM'), 'M4 5h16v14H4zM8 9h8m-8 4h5'],
      ['ops/chat', tr('Tin nhắn', 'Messages'), 'M3 4h18v13H9l-6 4zM7 9h10m-10 4h6'],
    ],
  ],
  [
    tr('Sản phẩm & bài viết', 'Products & articles'),
    [
      ['ops/parts', tr('Phụ tùng', 'Parts'), 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20m0 6a4 4 0 1 0 0 8a4 4 0 1 0 0-8', 1],
      ['ops/services', tr('Dịch vụ & nâng cấp', 'Services & upgrades'), 'M20 3l-5 5 1 3 3 1 3-3a7 7 0 0 1-9 6l-7 7-4-4 7-7a7 7 0 0 1 11-8Z', 1],
      ['ops/news', tr('Bài viết', 'Articles'), 'M5 3h14v18H5zM8 7h8M8 11h8M8 15h5', 1],
    ],
  ],
  [
    tr('Quản lý', 'Management'),
    [
      ['ops/posts', tr('Duyệt bài', 'Moderation'), 'M4 5h16v15H4zM8 12l3 3 6-6', 1],
      ['ops/content', tr('Nội dung', 'Content'), 'M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M14 8h2', 1],
      [
        'ops/staff',
        tr('Nhân viên', 'Staff'),
        'M3 20a6 5 0 1 1 12 0M12 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0m4 0h6m-3-3v6',
        2,
      ],
      ['ops/audit', tr('Nhật ký', 'Activity log'), 'M4 6a10 10 0 1 1-1 10M4 2v5h5m3 0v6l4 2', 2],
    ],
  ],
];
export default function Menu({ role }) {
  const { username, setToken, setUsername } = useContext(MyContext);
  const { pathname } = useLocation();
  const moderation = role === 'moderator';
  const level = { admin: 2, manager: 1, sales: 0 }[role] ?? 0;
  const [open, set] = useState(false);
  useEffect(() => {
    set(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  const title = groups.flatMap((g) => g[1]).find((row) => '/admin/' + row[0] === pathname)?.[1] || 'TPV Auto';
  return (
    <div
      className="desk-navigation"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false);
      }}
    >
      {open && (
        <button
          aria-label={tr('Đóng menu', 'Close navigation')}
          className="desk-overlay"
          onClick={() => set(false)}
        />
      )}
      <aside className={'desk-side' + (open ? ' is-open' : '')}>
        <Link to="/admin/home" className="desk-logo">
          <em>TPV</em> Auto <small>ADMIN</small>
        </Link>
        <nav>
          {groups.map(([label, links]) => {
            const filtered = links.filter((l) => (moderation ? l[0] === 'ops/posts' : (l[3] || 0) <= level));
            return filtered.length ? (
              <section key={label}>
                <h3>{label}</h3>
                {filtered.map(([path, name, d]) => (
                  <NavLink key={path} to={'/admin/' + path} onClick={() => set(false)}>
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d={d} />
                    </svg>
                    {name}
                  </NavLink>
                ))}
              </section>
            ) : null;
          })}
        </nav>
        <button
          onClick={() => {
            setToken('');
            setUsername('');
          }}
        >
          {tr('Đăng xuất', 'Sign out')} ↗
        </button>
      </aside>
      <header className="desk-bar">
        <button
          aria-label={tr('Menu quản trị', 'Open navigation')}
          aria-expanded={open}
          onClick={() => set((v) => !v)}
        >
          ☰
        </button>
        <b>{title}</b>
        <Display />
        <span className="desk-avatar">{username?.slice(0, 1).toUpperCase()}</span>
        <div>
          <b>{username}</b>
          <small>
            {moderation
              ? tr('Kiểm duyệt viên', 'Moderator')
              : [tr('Tư vấn viên', 'Sales'), tr('Quản lý', 'Manager'), tr('Quản trị viên', 'Administrator')][
                  level
                ]}
          </small>
        </div>
      </header>
    </div>
  );
}
