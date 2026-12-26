import { vehicleDocuments, vehicleLaw } from '../data/customsLaw';
import { completeRegistrationDate } from '../../vehicleRegistration';

export type VehicleReview = {
  chassis: string;
  registration: string;
  manufacture: string;
  steering: string;
  category: string;
  arrival: string;
  permit: string;
  confirmedDocument: boolean;
};

type Props = VehicleReview & {
  onArrival: (value: string) => void;
  onPermit: (value: string) => void;
  onDocument: (value: boolean) => void;
};

export function vehicleLawChecks(props: VehicleReview) {
  const fullDate = completeRegistrationDate(props.registration);
  const ordinary = ['binek_8703', 'motosiklet_8711'].includes(props.category);
  let age = 'Bilgi eksik';
  let ageDetail = 'İlk tescil ve limana varış gününü girin. Eksik gün için tahmin kullanılmaz.';
  if (props.registration && props.arrival && fullDate && props.arrival >= fullDate) {
    age = 'Uzman teyidi gerekiyor';
    const anniversary = String(Number(fullDate.slice(0, 4)) + 5) + fullDate.slice(4);
    ageDetail = ordinary
      ? (props.arrival >= anniversary
        ? 'İlk tescilden itibaren beş yıl dolmuş görünüyor. Md. 5 ve varsa istisnayı teyit edin.'
        : 'İlk tescilden itibaren beş yıl dolmamış görünüyor. Araç sınıfını ve diğer izin koşullarını teyit edin.')
      : 'İş aracı sınıfı ve uygulanacak süreyi md. 7 kapsamında teyit edin.';
  }

  return [
    ['Kayıt / ihracat belgesi', props.confirmedDocument && props.chassis.trim() ? 'Belge tamam' : 'Bilgi eksik',
      'Şasi numarasını ve kayıt ya da ihracat belgesini karşılaştırın.'],
    ['Yaş ve limana varış', age, ageDetail],
    ['Direksiyon', !props.steering ? 'Bilgi eksik' : 'Uzman teyidi gerekiyor',
      props.steering === 'Sol' ? 'Sol direksiyon için uygulanabilir istisna ve izin belgesini teyit edin.' : 'Belge ve araç üzerindeki direksiyon yönünü doğrulayın.'],
    ['İthal izin belgesi', props.permit.trim() ? 'Uzman teyidi gerekiyor' : 'Bilgi eksik',
      'İzin numarası ile aracın şasi bilgisi ve izin kapsamı karşılaştırılmalı.'],
  ];
}

export function VehicleLawChecklist(props: Props) {
  const checks = vehicleLawChecks(props);
  return <section className="space-y-2 rounded border p-3 text-xs">
    <h3 className="font-semibold">Araç ithalatı mevzuat kontrolü</h3>
    <div className="grid gap-2 sm:grid-cols-2">
      <label>Planlanan / fiilî limana varış
        <input className="ml-2 rounded border p-1" type="date" value={props.arrival} onChange={(event) => props.onArrival(event.target.value)} />
      </label>
      <label>İthal izin numarası
        <input className="ml-2 rounded border p-1" value={props.permit} onChange={(event) => props.onPermit(event.target.value)} />
      </label>
    </div>
    <label><input type="checkbox" checked={props.confirmedDocument} onChange={(event) => props.onDocument(event.target.checked)} /> Koçanı ve şasi numarasını karşılaştırdım</label>
    <p>İlk tescil: {props.registration || '—'} · İmal tarihi: {props.manufacture || '—'}</p>
    <ul className="space-y-1">
      {checks.map(([label, status, detail]) => <li key={label}><strong>{label} · {status}</strong> — {detail}</li>)}
    </ul>
    <div className="flex flex-wrap gap-3">
      <a className="underline" href={vehicleLaw} target="_blank" rel="noreferrer">Yaş Sınırlandırılması Tüzüğü</a>
      <a className="underline" href={vehicleDocuments} target="_blank" rel="noreferrer">Ticaret Dairesi belge listesi</a>
    </div>
  </section>;
}
