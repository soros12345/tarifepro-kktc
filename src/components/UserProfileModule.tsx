import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';
import { validateGtip } from '../utils/moduleUtils';

export function UserProfileModule() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gtip, setGtip] = useState('');
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useRecord<string>('user_profile', '{}');

  const handleSave = () => {
    if (!name.trim() || !email.trim()) {
      alert('Ad ve e-posta zorunludur.');
      return;
    }
    const gtipCode = validateGtip(gtip);
    if (gtip && !gtipCode) {
      alert('Geçersiz GTİP kodu.');
      return;
    }
    setProfile(JSON.stringify({ name, email, gtip: gtipCode }));
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Kullanıcı Profili</h1>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span>Ad Soyad</span>
          <input className="rounded border p-2" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span>E-posta</span>
          <input className="rounded border p-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span>GTİP kodu (opsiyonel)</span>
          <input className="rounded border p-2" value={gtip} onChange={(e) => setGtip(e.target.value)} />
        </label>
      </div>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={handleSave}>
        Kaydet
      </button>
      {saved && <p className="text-green-700">Profil kaydedildi.</p>}
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı; veriler sunucuya yazılır.</p>}
    </div>
  );
}