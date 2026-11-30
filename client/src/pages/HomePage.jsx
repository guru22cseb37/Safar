import HeroSearch from '../components/home/HeroSearch';
import QuickDestinations from '../components/home/QuickDestinations';
import HowItWorks from '../components/home/HowItWorks';
import SafetyDisclosure from '../components/home/SafetyDisclosure';

export default function HomePage() {
  return (
    <>
      <HeroSearch />
      <QuickDestinations />
      <HowItWorks />
      <SafetyDisclosure />
    </>
  );
}
