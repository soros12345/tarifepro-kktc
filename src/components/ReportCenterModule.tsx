import { demo, useRecord } from '../utils/cloud';
import { useState } from 'react';

export function ReportCenterModule() {
  const [format, setFormat] = useState('PDF');
  const [reports, setReports] = useRecord<string>('report_center_reports', '[]');

  const generate = () => {
    const list = JSON.parse(reports);
    list.unshift({ format, date: new Date().toISOString() });
    setReports(JSON.stringify(list));
    alert('Rapor oluşturuldu (demo).');
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 space-y-4">
      <h1 className="text-2xl font-bold">Rapor Merkezi</h1>
      <select className="rounded border p-2" value={format} onChange={(e) => setFormat(e.target.value)}>
        <option>PDF</option>
        <option>Excel</option>
        <option>CSV</option>
      </select>
      <button className="rounded bg-blue-700 px-4 py-2 text-white" onClick={generate}>
        Rapor Oluştur (demo)
      </button>
      {!demo && <p className="text-xs text-slate-500">Demo modu kapalı.</p>}
    </div>
  );
}