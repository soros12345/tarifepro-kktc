import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function ApiGatewayModule() {
  const [url, setUrl] = useState('');
  const [endpoints, setEndpoints] = useRecord<string>('api_gateway_endpoints', '[]');

  const test = () => {
    if (!url.trim()) return;
    const list = JSON.parse(endpoints);
    list.unshift({ url, date: new Date().toISOString() });
    setEndpoints(JSON.stringify(list));
    alert('Bağlantı test edildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">API Entegrasyonu</h1>
      <label className="flex flex-col gap-1 max-w-lg">
        <span>Harici API adresi</span>
        <input className="rounded border p-2" value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={test}>
        Bağlantıyı Test Et (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}