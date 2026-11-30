import Navbar from './Navbar';
import Footer from './Footer';
import OnboardingModal from '../common/OnboardingModal';
import PwaStatusBar from '../common/PwaStatusBar';

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <PwaStatusBar />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <Footer />
      <OnboardingModal />
    </div>
  );
}
