import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function MultiTenantModule() {
  const [tenant, setTenant] = useState('Varsayılan Vezne');
  const [saved, setSaved] = useRecord<string>('multi_tenant_config', '{}');

  const handleSave = () => {
    if (!tenant.trim()) return;
    setSaved(JSON.stringify({ tenant, date: new Date().toISOString() }));
    alert('Vezne kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Çoklu Vezne / Şirket</h1>
      <label className="flex flex-col gap-1 max-w-md">
        <span>Aktif vezne</span>
        <input className="rounded border p-2" value={tenant} onChange={(e) => setTenant(e.target.value)} />
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={handleSave}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}