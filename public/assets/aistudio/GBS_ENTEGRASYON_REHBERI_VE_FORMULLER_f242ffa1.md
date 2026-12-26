# KKTC Gümrük Bilgi Sistemi (GBS) Kapsamlı Entegrasyon ve Formül Rehberi

Bu belge, **https://gbs.gov.ct.tr** canlı portalında yapılan uçtan uca inceleme sonucunda; portala bilgi ve evrak yükleyecek harici yazılımlar için gerekli tüm **veri modellerini, PrimeFaces form seçicilerini, hesaplama formüllerini ve evrak kodlarını** bir araya getirmektedir.

---

## 1. Sistem Mimarisi ve Temel Kurallar

* **Platform Altyapısı:** JavaServer Faces (JSF 2.x) ve PrimeFaces 7.0.
* **Oturum Yönetimi:** `JSESSIONID` oturum çerezi üzerinden yürütülür. Form gönderimlerinde dinamik `javax.faces.ViewState` belirteci zorunludur.
* **Asenkron Kuyruk:** PrimeFaces formlarında bir alandan diğerine geçerken AJAX kuyruğu (`PrimeFaces.ajax.Queue`) çalışır. Bu kuyruk boşalmadan sonraki adıma geçilirse form durumu kilitlenir.
* **Ana Modüller:**
  * **DBY (Detaylı Beyanname Yönetimi):** `https://gbs.gov.ct.tr/dby/detaylibeyanname`
  * **OBY (Özet Beyan Yönetimi):** `https://gbs.gov.ct.tr/oby/ozetbeyanislemleri/ozet-beyanlar`
  * **TAH (Tahsilat & Tahakkuk):** `https://gbs.gov.ct.tr/tah/tahakkuk-islemi`
  * **TAR (Tarife & Mevzuat):** `https://gbs.gov.ct.tr/tar/izleme`

---

## 2. Detaylı Beyanname (DBY) Veri Ağacı ve Form Haritası

GBS'de bir beyanname açıldığında sol tarafta `#agacForm:detaylibeyannameAgac` ağaç yapısı yer alır. Veri girişi ve evrak yükleme bu ağaç üzerinden ilerler:

```
Detaylı Beyanname
├── 1. Genel Bilgiler
├── 2. Firma Kişisel Bilgiler
├── 3. Finansal Bilgiler
├── 4. Taşıma Bilgileri
├── 5. Mesajlaşma
├── 6. Özet Beyan Açma
├── 7. Belgeler (Evrak Yükleme Modülü)
├── 8. Kalem Bilgileri (Eşya Kalemleri)
│   └── Kalem 1 - [GTİP Kodu]
│       ├── Genel Bilgiler
│       ├── Eşya ve Ölçü Bilgileri
│       ├── Finansal Bilgiler
│       ├── Tarife Bilgileri
│       └── Diğer Bilgiler
├── 9. Teminat İşlemleri
└── 10. Tarihçe
```

### Bölüm Bazlı Canlı Alanlar ve ID Karşılıkları

| Bölüm | Alan Adı | Canlı HTML / PrimeFaces ID | Zorunlu mu? | Açıklama / Örnek Değer |
|---|---|---|:---:|---|
| **Genel Bilgiler** | Rejim Kodu | `#form:rejim_input` / `#form:rejim` | **Evet** | `4000` (İthalat), `1000` (İhracat), `7100` (Antrepo) |
| **Genel Bilgiler** | Giriş/Çıkış İdaresi | `#form:gumrukIdaresi_input` | **Evet** | `010300 - Lefkoşa Kargo`, `020000 - Gazimağusa` |
| **Genel Bilgiler** | Basitleştirilmiş Usul | `#form:basitlestirilmisUsul_input` | Hayır | `101`, `104 - Varış Öncesi Beyan` vb. |
| **Firma Bilgileri** | Gönderici Firma | `input[id*="gondericiUnvan"]` | **Evet** | Firma adı ve ülke kodu (Örn: `NEPTRA TEKN. A.Ş.` - `TC`) |
| **Firma Bilgileri** | Alıcı Vergi No | `input[id*="aliciVergiNo"]` | **Evet** | KKTC Vergi Dairesi tescil no (Örn: `047001244`) |
| **Firma Bilgileri** | Temsilci / Müşavir | `input[id*="temsilciKimlikNo"]` | **Evet** | Müşavir adı ve KKTC Kimlik No |
| **Taşıma Bilgileri**| Sınırdaki Taşıma Şekli | `#form:tasimaSekli_input` | **Evet** | `10` (Deniz), `30` (Kara), `40` (Hava) |
| **Taşıma Bilgileri**| Sınırdaki Aracın Kimliği| `input[id*="sinirdakiAracKimligi"]` | **Evet** | Gemi Adı ("MARİN"), Uçuş No veya Plaka |
| **Taşıma Bilgileri**| Yükleme Boşaltma Yeri | `input[id*="yuklemeBosaltmaYeri"]` | **Evet** | Örn: `TAŞUCU`, `MERSİN`, `İSTANBUL` |
| **Taşıma Bilgileri**| Eşyanın Bulunduğu Yer | `input[id*="esyaninBulunduguYer"]`| **Evet** | Örn: `LEFKOŞA KARGO`, `GAZİMAĞUSA LİMAN` |
| **Kalem - Eşya** | [33] GTİP Kodu | `input[id*="gtip"]` | **Evet** | 12 Haneli GTİP (Örn: `847130000000`) |
| **Kalem - Eşya** | Malın Ticari Tanımı | `input[id*="ticariTanim"]` | **Evet** | Eşyanın ticari unvanı |
| **Kalem - Eşya** | Tamamlayıcı Ölçü | `select[id*="tamamlayiciOlcu"]` | **Evet** | `C62 - Adet`, `KGM - Kilogram` |
| **Kalem - Eşya** | Brüt Ağırlık (Kg) | `input[id*="brutAgirlik"]` | **Evet** | Sayısal (Örn: `5.20`) |
| **Kalem - Eşya** | Net Ağırlık (Kg) | `input[id*="netAgirlik"]` | **Evet** | Sayısal (Örn: `4.50`) |
| **Kalem - Finans** | Teslim Şekli | `select[id*="teslimSekli"]` | **Evet** | Incoterms: `DAP`, `CIF`, `FOB`, `EXW` |
| **Kalem - Finans** | Fatura Bedeli | `input[id*="faturaBedeli"]` | **Evet** | Kalem döviz tutarı (Örn: `189700.00`) |
| **Kalem - Finans** | Navlun Bedeli | `input[id*="navlunBedeli"]` | **Evet** | Kalem navlun payı |
| **Kalem - Finans** | Sigorta Bedeli | `input[id*="sigortaBedeli"]` | Hayır | Varsa sigorta payı |

---

## 3. Evrak Yükleme Modülü (`form:yeniBelgeDataTable`)

GBS'de belgeler beyanname düzeyinde veya kalem düzeyinde eklenir. Canlı sistemde tespit edilen zorunlu belge tipleri ve kodları şunlardır:

### Standart Belge Kodları

| Belge Kodu | Belge Adı | Açıklama |
|---|---|---|
| **`BLG0022`** | Ticari Fatura | Satıcı firmanın kestiği orijinal fatura (Zorunlu) |
| **`BLGRK02`** | Konşimento | Denizyolu / Havayolu / Karayolu taşıma senedi |
| **`BLGRK12`** | Çeki Listesi (Packing List) | Kap, koli ve ağırlık döküm listesi |
| **`BLG0067`** | Ordino | Taşıyıcı firmanın mal teslim talimatı |
| **`BLGIMBTHOI`** | BTHK İthalat Ön İzin Belgesi | Elektronik, telsiz, haberleşme eşyaları için ön izin |
| **`BLGIMEMOOI`** | EMO İthalat Ön İzin Belgesi | Elektrik Mühendisleri Odası uygunluk belgesi |
| **`BLG0001`** | Menşe Şahadetnamesi | Tercihli tarife / menşe ispat belgesi |

### Belge Formu Alanları (Form: `#form`)
1. **Belge Tipi:** `#form:belgeTipi_input` (Yukarıdaki kodlardan biri seçilir)
2. **Belge Durumu:** `#form:belgeDurum_input` (`Var`, `Yok`, `Sonradan Verilecek`)
3. **Referans No:** `#form:belgeReferansNo` (Fatura No, Konşimento No, İzin Belge No)
4. **Belge Tarihi:** `#form:belgeTarihComponent:belgeTarihi_input` (`GG/AA/YYYY`)
5. **Açıklama:** `#form:aciklama` (Opsiyonel açıklama metni)
6. **Dosya Yükleme:** `.ui-fileupload input[type="file"]` (PDF formatında dosya yüklenir)
7. **Kaydetme Butonu:** `#form:yeniButton` veya `#form:guncelleButton`

---

## 4. Gümrük Vergisi, Fon ve Ardiye Hesaplama Formülleri

Canlı sistemin **Tarife Bilgileri** ve **Ardiye Hesaplama** ekranlarından çıkarılan matematiksel formüller:

### A. Gümrük Kıymeti (CIF Bedeli) Formülü
Gümrük vergilerinin matrahını oluşturan CIF bedeli:

$$\text{CIF (TRY)} = (\text{Fatura Bedeli} + \text{Navlun} + \text{Sigorta} + \text{Yurt Dışı Giderler}) \times \text{Döviz Kuru}$$

### B. Kalem Vergileri Formülü
Her kalem için GBS'nin uyguladığı standart vergi kodları ve formülleri:

1. **Stopaj (Kod: 9186):**
   $$\text{Stopaj} = \text{CIF} \times 4\%$$
2. **BRT Bandrol Ücreti (Kod: 9726):** *(Elektronik/Görsel-İşitsel Eşyalarda)*
   $$\text{BRT Bandrol} = \text{CIF} \times 1\%$$
3. **Gümrük Vergisi (Kod: 9000):** *(GTİP ve Menşe ülkeye göre)*
   $$\text{Gümrük Vergisi} = \text{CIF} \times \text{GV Oranı}$$
4. **Fiyat İstikrar Fonu - FİF (Kod: 9040):** *(Mevzuata tabi ürünlerde)*
   $$\text{FİF} = \text{CIF} \times \text{FİF Oranı}$$
5. **K.D.V. Matrahı ve Tutarı (Kod: 9015):**
   $$\text{KDV Matrahı} = \text{CIF} + \text{Gümrük Vergisi} + \text{FİF} + \text{BRT Bandrol} + \text{Diğer Masraflar}$$
   $$\text{KDV} = \text{KDV Matrahı} \times 16\% \quad (\text{İndirimli ürünlerde } 5\% \text{ veya } 10\%)$$
6. **Toplam Kalem Tahakkuku:**
   $$\text{Toplam Vergi} = \text{Stopaj} + \text{BRT Bandrol} + \text{Gümrük Vergisi} + \text{FİF} + \text{KDV}$$

### C. Ardiye Ücreti Hesaplama Formülü
Gümrük ambarlarında bekleyen yükler için uygulanan ardiye hesabı:

1. **Net Gün Sayısı:**
   $$\text{Net Gün} = \max(0, (\text{Ambar Çıkış Tarihi} - \text{Yük Boşaltma Tarihi}) - \text{Serbest Gün (3 Gün)})$$
2. **Hesaplama:**
   $$\text{Ardiye Bedeli} = \left(\frac{\text{Brüt Ağırlık (Kg)}}{1000}\right) \times \text{Net Gün} \times \text{Birim Günlük Tarife}$$
   $$\text{Toplam Ardiye} = \text{Ardiye Bedeli} + (\text{Ardiye Bedeli} \times 16\% \text{ KDV})$$

---

## 5. Uygulamanız İçin Veritabanı ve JSON Şeması

Kendi uygulamanızda beyanname oluştururken aşağıdaki JSON veri yapısını kullanabilirsiniz:

```json
{
  "submitMode": "draft",
  "declaration": {
    "regimeCode": "4000",
    "customsOffice": "010300 - Lefkoşa Kargo Gümrük Şube Amirliği",
    "transportType": "10",
    "parties": {
      "exporterName": "NEPTRA TEKN. A.Ş.",
      "exporterCountry": "TC",
      "importerTaxNo": "047001244",
      "importerName": "ALADAĞ BÜROTEKNİK LİMİTED",
      "agentName": "TALAT AVCI"
    },
    "transport": {
      "borderVehicleName": "MARİN",
      "exitVehiclePlate": "TPG027/2005R",
      "loadingPlace": "TAŞUCU",
      "locationOfGoods": "LEFKOŞA KARGO"
    },
    "items": [
      {
        "gtip": "847130000000",
        "commercialDescription": "Taşınabilir Otomatik Bilgi İşlem Makineleri (Laptop)",
        "salesQuantity": 1.0,
        "grossWeightKg": 5.2,
        "netWeightKg": 4.5,
        "deliveryTerms": "DAP",
        "invoiceAmount": "189700.00",
        "freightAmount": "5015.60",
        "currency": "TRY"
      }
    ]
  },
  "documents": [
    {
      "code": "BLG0022 - Fatura",
      "status": "Var",
      "refNo": "0841",
      "date": "19/11/2026",
      "description": "Ticari Satış Faturası",
      "filePath": "C:/evraklar/fatura.pdf"
    },
    {
      "code": "BLGRK02 - Konşimento",
      "status": "Var",
      "refNo": "BL-2026-987654",
      "date": "19/11/2026",
      "description": "Taşıma Senedi",
      "filePath": "C:/evraklar/konsimento.pdf"
    },
    {
      "code": "BLGRK12 - Çeki Listesi",
      "status": "Var",
      "refNo": "PL-2026-001",
      "date": "19/11/2026",
      "description": "Koli ve Ağırlık Detay Listesi",
      "filePath": "C:/evraklar/packing_list.pdf"
    }
  ]
}
```

---

## 6. REST API Entegrasyon Servisinin Çalıştırılması

Hazırlanan Playwright servisi üzerinden uygulamanız GBS'ye doğrudan bağlanır:

1. **Servisi Başlatma:**
   ```bash
   npm start
   ```
   Servis `http://localhost:3100` portunda çalışır.

2. **Beyanname ve Evrak Gönderme Uç Noktası:**
   * **URL:** `POST http://localhost:3100/api/declarations/submit`
   * **İstek Gövdesi (Body):** Yukarıdaki JSON yükü.
   * **Yanıt:** GBS'den dönen onay mesajları, yüklenen evrakların başarı durumları ve oluşan tescil/taslak numarası.

3. **Yerel Hesaplama Motoru (Opsiyonel):**
   GBS'ye göndermeden önce uygulamanız içinde vergileri hesaplamak isterseniz [`src/services/calculator.js`](file:///C:/Users/Gumruk-/.openmausbot/task-workspaces/75d58e04-effa-4bb9-b59c-046074335a02/693d8572-3a97-4ac7-abfd-177df21205a8/src/services/calculator.js) modülünü doğrudan çağırabilirsiniz:
   ```javascript
   const calculator = require('./src/services/calculator');
   const taxes = calculator.calculateItemTaxes({
     cifTl: 194715.60,
     withholdingRate: 4.0,
     bandrolRate: 1.0,
     vatRate: 16.0
   });
   console.log(taxes);
   ```
