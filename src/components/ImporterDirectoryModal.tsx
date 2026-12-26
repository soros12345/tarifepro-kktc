import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { IMPORTER_STATUS_PRESETS } from '../data/kktcExemptions';
import { ImporterCompanyProfile, ImporterStatus } from '../types/tariff';
import { loadImporterProfiles, saveImporterProfiles } from '../utils/storage';

interface ImporterDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentHeader: {
    importerName: string;
    importerTaxNo: string;
    importerStatus: ImporterStatus;
    portOfEntry: string;
  };
  onSelectProfile: (profile: ImporterCompanyProfile) => void;
}

interface ProfileFormState {
  id: string | null;
  companyName: string;
  taxNo: string;
  importerStatus: ImporterStatus;
  defaultPortOfEntry: string;
  powerOfAttorneyExpiry: string;
  phone: string;
  email: string;
  notes: string;
}

function emptyFormState(): ProfileFormState {
  return {
    id: null,
    companyName: '',
    taxNo: '',
    importerStatus: 'commercial',
    defaultPortOfEntry: 'Gazimağusa Limanı',
    powerOfAttorneyExpiry: '',
    phone: '',
    email: '',
    notes: '',
  };
}

function getPoaStatus(expiryDate: string): {
  kind: 'none' | 'expired' | 'expiring' | 'valid';
  label: string;
} {
  if (!expiryDate) {
    return { kind: 'none', label: 'Vekalet tarihi girilmedi' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiryDate}T00:00:00`);
  if (Number.isNaN(exp.getTime())) {
    return { kind: 'none', label: 'Geçersiz tarih' };
  }
  const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { kind: 'expired', label: `Vekalet Süresi Dolmuş (${expiryDate})` };
  }
  if (diffDays <= 30) {
    return { kind: 'expiring', label: `${diffDays} gün içinde doluyor (${expiryDate})` };
  }
  return { kind: 'valid', label: `Geçerli (${expiryDate})` };
}

export function ImporterDirectoryModal({
  isOpen,
  onClose,
  currentHeader,
  onSelectProfile,
}: ImporterDirectoryModalProps) {
  const [profiles, setProfiles] = useState<ImporterCompanyProfile[]>(() => loadImporterProfiles());
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProfileFormState>(emptyFormState);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setProfiles(loadImporterProfiles());
      setFormError('');
    }
  }, [isOpen]);

  const filteredProfiles = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return profiles;
    return profiles.filter(
      (p) =>
        p.companyName.toLocaleLowerCase('tr-TR').includes(q) ||
        p.taxNo.toLocaleLowerCase('tr-TR').includes(q) ||
        p.defaultPortOfEntry.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [profiles, query]);

  if (!isOpen) return null;

  const persist = (next: ImporterCompanyProfile[]) => {
    setProfiles(next);
    saveImporterProfiles(next);
  };

  const handleOpenNew = () => {
    setForm(emptyFormState());
    setFormError('');
    setFormOpen(true);
  };

  const handlePrefillFromHeader = () => {
    const existing = profiles.find(
      (p) =>
        (currentHeader.importerTaxNo &&
          p.taxNo.trim().toLowerCase() === currentHeader.importerTaxNo.trim().toLowerCase()) ||
        (currentHeader.importerName &&
          p.companyName.trim().toLocaleLowerCase('tr-TR') ===
            currentHeader.importerName.trim().toLocaleLowerCase('tr-TR'))
    );

    if (existing) {
      setForm({
        id: existing.id,
        companyName: currentHeader.importerName || existing.companyName,
        taxNo: currentHeader.importerTaxNo || existing.taxNo,
        importerStatus: currentHeader.importerStatus,
        defaultPortOfEntry: currentHeader.portOfEntry || existing.defaultPortOfEntry,
        powerOfAttorneyExpiry: existing.powerOfAttorneyExpiry,
        phone: existing.phone,
        email: existing.email,
        notes: existing.notes,
      });
    } else {
      setForm({
        ...emptyFormState(),
        companyName: currentHeader.importerName,
        taxNo: currentHeader.importerTaxNo,
        importerStatus: currentHeader.importerStatus,
        defaultPortOfEntry: currentHeader.portOfEntry || 'Gazimağusa Limanı',
      });
    }
    setFormError('');
    setFormOpen(true);
  };

  const handleEdit = (profile: ImporterCompanyProfile) => {
    setForm({
      id: profile.id,
      companyName: profile.companyName,
      taxNo: profile.taxNo,
      importerStatus: profile.importerStatus,
      defaultPortOfEntry: profile.defaultPortOfEntry,
      powerOfAttorneyExpiry: profile.powerOfAttorneyExpiry,
      phone: profile.phone,
      email: profile.email,
      notes: profile.notes,
    });
    setFormError('');
    setFormOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) {
      setFormError('İthalatçı firma unvanı zorunludur.');
      return;
    }

    const nowIso = new Date().toISOString();
    if (form.id) {
      const next = profiles.map((p) =>
        p.id === form.id
          ? {
              id: p.id,
              companyName: form.companyName.trim(),
              taxNo: form.taxNo.trim(),
              importerStatus: form.importerStatus,
              defaultPortOfEntry: form.defaultPortOfEntry.trim() || 'Gazimağusa Limanı',
              powerOfAttorneyExpiry: form.powerOfAttorneyExpiry.trim(),
              phone: form.phone.trim(),
              email: form.email.trim(),
              notes: form.notes.trim(),
              updatedAt: nowIso,
            }
          : p
      );
      persist(next);
    } else {
      const created: ImporterCompanyProfile = {
        id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        companyName: form.companyName.trim(),
        taxNo: form.taxNo.trim(),
        importerStatus: form.importerStatus,
        defaultPortOfEntry: form.defaultPortOfEntry.trim() || 'Gazimağusa Limanı',
        powerOfAttorneyExpiry: form.powerOfAttorneyExpiry.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        notes: form.notes.trim(),
        updatedAt: nowIso,
      };
      persist([created, ...profiles]);
    }

    setFormOpen(false);
    setFormError('');
  };

  const handleDelete = (id: string) => {
    persist(profiles.filter((p) => p.id !== id));
    if (form.id === id) {
      setFormOpen(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="İthalatçı Firma Rehberi ve Vekaletname Takibi"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-blue-700 dark:text-blue-400" />
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                KKTC İthalatçı Firma Rehberi &amp; Vekaletname Takibi ({profiles.length})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kayıtlı mükelleflerin vergi no, teşvik/muafiyet statüsü ve vekaletname geçerlilik tarihlerini tek tıkla beyannameye aktarın.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/50">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Firma adı, vergi/sicil no veya liman ara..."
              className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrefillFromHeader}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-3 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200 dark:hover:bg-blue-900/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Mevcut Beyannameden Kaydet</span>
            </button>

            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Yeni Firma Ekle</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {formOpen && (
            <form
              onSubmit={handleSaveForm}
              className="rounded-md border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-950/60"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {form.id ? 'İthalatçı Kartını Düzenle' : 'Yeni İthalatçı Firma Kartı'}
                </h4>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  İptal
                </button>
              </div>

              {formError && (
                <div className="mt-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                  {formError}
                </div>
              )}

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs sm:col-span-2">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Firma Unvanı *
                  </span>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
                    placeholder="Örn. Kıbrıs Yapı Market Ltd."
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Vergi / İthalatçı Sicil No
                  </span>
                  <input
                    type="text"
                    value={form.taxNo}
                    onChange={(e) => setForm((f) => ({ ...f, taxNo: e.target.value }))}
                    placeholder="MS-123456"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    İthalatçı Statüsü (Otomatik Muafiyet)
                  </span>
                  <select
                    value={form.importerStatus}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, importerStatus: e.target.value as ImporterStatus }))
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {IMPORTER_STATUS_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Varsayılan Giriş Kapısı
                  </span>
                  <input
                    type="text"
                    value={form.defaultPortOfEntry}
                    onChange={(e) => setForm((f) => ({ ...f, defaultPortOfEntry: e.target.value }))}
                    placeholder="Gazimağusa Limanı"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Müşavir Vekaletname Bitiş Tarihi
                  </span>
                  <input
                    type="date"
                    value={form.powerOfAttorneyExpiry}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, powerOfAttorneyExpiry: e.target.value }))
                    }
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Telefon</span>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+90 392 ..."
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">E-posta</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="ithalat@firma.com"
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Notlar</span>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Teşvik belge no, temsilci adı..."
                    className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="submit"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{form.id ? 'Güncelle' : 'Rehbere Kaydet'}</span>
                </button>
              </div>
            </form>
          )}

          {filteredProfiles.length === 0 ? (
            <div className="rounded-md border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {profiles.length === 0
                  ? 'Rehberde henüz kayıtlı ithalatçı firma yok.'
                  : 'Aramanızla eşleşen firma bulunamadı.'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                &ldquo;Mevcut Beyannameden Kaydet&rdquo; veya &ldquo;Yeni Firma Ekle&rdquo; butonunu kullanarak mükellef kartı oluşturabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-md border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {filteredProfiles.map((profile) => {
                const statusPreset =
                  IMPORTER_STATUS_PRESETS.find((p) => p.id === profile.importerStatus) ??
                  IMPORTER_STATUS_PRESETS[0];
                const poa = getPoaStatus(profile.powerOfAttorneyExpiry);

                return (
                  <div
                    key={profile.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-950/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {profile.companyName}
                        </span>
                        {profile.taxNo && (
                          <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
                            · {profile.taxNo}
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                        <span>Statü: {statusPreset.shortDesc}</span>
                        <span>· Kapı: {profile.defaultPortOfEntry || 'Gazimağusa Limanı'}</span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono ${
                            poa.kind === 'expired'
                              ? 'font-semibold text-rose-700 dark:text-rose-400'
                              : poa.kind === 'expiring'
                                ? 'font-semibold text-amber-700 dark:text-amber-400'
                                : poa.kind === 'valid'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-500'
                          }`}
                        >
                          {(poa.kind === 'expired' || poa.kind === 'expiring') && (
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                          )}
                          <span>· Vekalet: {poa.label}</span>
                        </span>
                      </div>

                      {(profile.phone || profile.email || profile.notes) && (
                        <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          {[profile.phone, profile.email, profile.notes].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProfile(profile);
                          onClose();
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Beyannameye Aktar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleEdit(profile)}
                        aria-label={`${profile.companyName} düzenle`}
                        className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(profile.id)}
                        aria-label={`${profile.companyName} sil`}
                        className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
