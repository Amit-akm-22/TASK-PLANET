import { Clock, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import BottomNavigation from '../components/BottomNavigation';

export default function Placeholder({ title, description }) {
  return (
    <>
      <Navbar title={title} />

      <main className="page-content" style={{ justifyContent: 'center' }}>
        <section className="state-card">
          <div className="state-card__icon">
            <Clock size={26} />
          </div>
          <h2 className="state-card__title">{title} — Coming Soon</h2>
          <p className="state-card__subtitle">
            {description ||
              `The ${title} module is under development. For this assignment, the Social section is live and fully functional.`}
          </p>
          <Link to="/social" className="btn btn--primary" style={{ marginTop: 6 }}>
            <Globe size={16} />
            <span>Go to Social Feed</span>
          </Link>
        </section>
      </main>

      <BottomNavigation />
    </>
  );
}
