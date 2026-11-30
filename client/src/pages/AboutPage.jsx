import PhasePreviewPage from '../components/common/PhasePreviewPage';
import DataManagerPanel from '../components/data/DataManagerPanel';

export default function AboutPage() {
  return (
    <PhasePreviewPage
      title="About Safar & Transit Data"
      phaseLabel="Project Mission & Data Transparency"
      description="Passengers travelling by bus in unfamiliar cities often do not know which stop is theirs, how far away it is, or when to prepare to get down. Safar solves this with local GPS monitoring, multi-stage alerts, and verifiable public transport datasets."
      plannedFeatures={[
        'Designed for first-time visitors, elderly passengers, and daily commuters',
        'No account required to start a journey',
        'Local-first distance calculation with transparent browser limitations',
        'Real MTC Chennai GTFS integration + admin importer for expanding across India',
      ]}
    >
      <DataManagerPanel />
    </PhasePreviewPage>
  );
}
