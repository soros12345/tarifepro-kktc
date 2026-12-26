# TarifePro bakım görevi

Yalnız bu özel sitenin güncel get_site kaydındaki current_live_url adresini ve güncel hizmet erişimini kullan. Hizmet belirtecini günlüklerde, dosyalarda veya komut satırında gösterme. OAI-Sites-Authorization başlığında Bearer olarak yalnız aynı siteye gönder. Yönlendirmeleri izleme. İçerik türü application/json. Ziyaretçi kimliğini taklit etme.

1. POST /api/daily?task=backup çağrısında boş JSON nesnesi gönder. Aynı Kıbrıs günü için yeniden çalıştırmak mevcut yedeği korur.
2. POST /api/daily?task=law çağrısı V67.2 kayıtlı 12 resmî kaynak sayfasının PDF bağlantılarını tarar; önceki bağlantı listesini, erişim durumunu ve son 30 çalışmayı saklar. Eski kurum izleme kuyruğu korunur. Hata veya kısmi sonuçta resmî sitelerde güncel Resmî Gazete, ithalat, gümrük, tarife ve vergi PDF bağlantılarını web aramasıyla kontrol et. Doğruladığın yeni bağlantıları aynı çağrıda links dizisi içinde url ve title alanlarıyla gönder. Belgeyi hukuk görüşü veya otomatik vergi oranı olarak kullanma.
3. POST /api/daily?task=check ile günlük yedek tarihini ve tarama sonucunu tekrar oku. Hata alırsan bir kez yeniden dene. Eksik kaynakları ve sorunları bildir. Kullanıcı belgelerini indirme, siteyi yeniden yayımlama veya erişimini değiştirme.
