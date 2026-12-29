import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function DocumentArchiveModule() {
  const [file, setFile] = useState<string>('');
  const [docs, setDocs] = useRecord<string>('document_archive_docs', '[]');

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.files?.[0]?.name || '';
    setFile(name);
    if (name) {
      const list = JSON.parse(docs);
      list.unshift({ name, date: new Date().toISOString() });
      setDocs(JSON.stringify(list));
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Belge Arşivi / OCR</h1>
      <input type="file" className="rounded border p-2" onChange={handleFile} />
      {file && <p className="text-sm text-slate-600">Seçilen belge: {file}</p>}
      <p className="text-sm text-slate-600">OCR ile metin çıkarma ve GTİP önerisi (demo).</p>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}