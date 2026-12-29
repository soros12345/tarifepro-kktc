import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function AccessControlModule() {
  const [role, setRole] = useState('editor');
  const [saved, setSaved] = useRecord<string>('access_control_config', '{}');

  const handleSave = () => {
    setSaved(JSON.stringify({ role, date: new Date().toISOString() }));
    alert('Rol kaydedildi (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Kullanıcı & Yetki</h1>
      <label className="flex flex-col gap-1 max-w-xs">
        <span>Rol</span>
        <select className="rounded border p-2" value={role} onChange={(e) => setRole(e.target.value)}>
          <option>admin</option>
          <option>editor</option>
          <option>viewer</option>
        </select>
      </label>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={handleSave}>
        Kaydet
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}