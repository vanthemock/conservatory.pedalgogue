import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { ClassroomApp } from './classroom/ClassroomApp';
import { hydrateConservatoryStorage } from './classroom/masteryLedger';
import './index.css';

registerSW({
  immediate: true
});

function ConservatoryRoot() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    hydrateConservatoryStorage()
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[#0b110f] text-[#f3eee4] text-xs font-mono tracking-wider">
        Initializing Pedalgogue Conservatory…
      </div>
    );
  }

  return <ClassroomApp />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConservatoryRoot />
  </StrictMode>
);
