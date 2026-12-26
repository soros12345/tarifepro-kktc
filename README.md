# TarifePro · KKTC Gümrük İşlemleri

Node.js 24 ile `npm ci` çalıştırın. Geliştirme için `npm run dev`, üretim çıktısı için
`npm run build` ve ardından `npm start` kullanın. Varsayılan adres
`http://127.0.0.1:3000` olur. Tür denetimi için `npm run lint` çalıştırın.

Yapay zekâyı açmak için `.env.example` dosyasını `.env.local` olarak kopyalayın.
`GEMINI_API_KEY` ve en az 32 karakterli rastgele bir `AI_ACCESS_TOKEN` girin.
Rastgele anahtar üretmek için `openssl rand -hex 32` kullanılabilir.
Arayüzde gereken anahtar uygulama erişim anahtarıdır. Gemini anahtarı sunucuda kalır.
Yapay zekâ için süreç başına 60 saniyede 10 doğrulanmış istek kabul edilir.
Dış erişimde HTTPS sağlayın ve yalnızca yetkili kullanıcılarla erişim anahtarını paylaşın.
Evrak ve GBS içeriği, kullanıcı onayıyla analiz için Google Gemini’ye aktarılır.

## Tarife kataloğu

`TARIFF_DATA_FILE`, resmî belge ve geçerlilik tarihleri kontrol edilmiş bir JSON dizi
dosyasına işaret eder. Her kayıtta `code` (12 haneli metin), `description`, `regime`,
`source` (HTTPS KKTC resmî kurum belge bağlantısı), `effectiveFrom` ve
`effectiveThrough` (YYYY-MM-DD) ile `rates` (sayısal yüzde değerleri) bulunur.
Yüzde alanları `gv`, `fif`, `gtsf`, `bandrol`, `stopaj`, `rihtim` ve `kdv` olarak
kullanılır. Muafiyet resmî kayıtta varsa 0 girilir. Eksik oranlar boş bırakılır.
Maktu ve bileşik kalemler ön hesapta elle değerlendirilir.

Paket, resmî konsolide tarife verisi içermez. Kataloğu kullanıma almadan önce menşeyi,
geçerlilik aralığını ve değişiklik emirnamelerini resmî belgelerden kontrol edin.
GTİP eşleşmesi kodun geçerli tarihli katalogda bulunduğunu gösterir. Eşyanın o kod
altında sınıflandırılması ayrıca incelenir.

Hesaplayıcı CIF tutarını seçilen kurla TL’ye çevirir ve her kalemin kullanıcı tarafından
girilen TL matrahına yüzde oranını uygular. TCMB alternatif kuru ayrıca seçilir.
GBS işlevi portal erişimini kontrol eder ve kullanıcının sağladığı çıktıları ayrıştırır.

Dış bağlantılar için ağınız bir HTTP vekil sunucusu gerektiriyorsa Node.js'i
`NODE_USE_ENV_PROXY=1` ile başlatın. Node.js bu ayarla ortamda tanımlı
`HTTPS_PROXY` ve `NO_PROXY` değişkenlerini kullanabilir.

## Sites dağıtımı

`npm run build:sites`, web arayüzü ve aynı API yollarını içeren bir Worker üretir.
Sites ortamında `GEMINI_API_KEY`, `AI_ACCESS_TOKEN` ve isteğe bağlı
`GEMINI_MODEL` sunucu değişkenleridir. Tarife kataloğu `TARIFF_DATA_JSON`
değişkeni üzerinden JSON olarak verilir. İstek sınırı Worker örneği başına uygulanır.

Beyanname iç onayı açık oturumdaki dosya sürümüne bağlıdır. XML iç inceleme
taslağıdır. Firma ortak dosyası için Sites D1 `DB` bağlaması ve `drizzle/`
migrasyonu gerekir. İnceleyiciye Site erişimi, Site sahibi tarafından ayrıca
verilir. Ortak dosya beyan taslağını, tahakkuk tutarlarını, belge türlerini ve
inceleme notunu saklar.
