import { NavLink } from 'react-router-dom';
import {
  ClipboardCheck,
  Globe,
  Home,
  Megaphone,
  MessageCircle,
  Trophy,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/home', label: 'Home', icon: Home },
  { to: '/tasks', label: 'Tasks', icon: ClipboardCheck },
  { to: '/promote', label: 'Promote', icon: Megaphone },
  { to: '/social', label: 'Social', icon: Globe },
  { to: '/leaderboard', label: 'Leader Board', icon: Trophy },
  { to: '/chat', label: 'Chat', icon: MessageCircle },
];

export default function BottomNavigation() {
  return (
    <nav className="bottom-nav" aria-label="Bottom Navigation">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`
          }
        >
          <Icon size={20} strokeWidth={2} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
