import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function PwaSupportModule() {
  const [enabled, setEnabled] = useState(false);
  const [config, setConfig] = useRecord<string>('pwa_config', '{}');

  const toggle = () => {
    setEnabled(!enabled);
    setConfig(JSON.stringify({ enabled: !enabled, date: new Date().toISOString() }));
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Mobil / PWA</h1>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={toggle}>
        {enabled ? 'PWA Kapat' : 'PWA Aç'} (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}