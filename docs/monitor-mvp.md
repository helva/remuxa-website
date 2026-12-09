# REMUXA Monitor — MVP teknik mimarisi ve geliştirme planı

## Ürün sınırı

`remuxa.com` statik ürün sitesi ve örnek verili demo için ayrılır. Önerilen `app.remuxa.com` oturum gerektiren izleme uygulamasına ayrılır. Collector, müşterinin kendi Linux sunucusunda veya VM'inde çalışır. Uygulama, toplama API'si ve bildirim işçileri merkezi platformda çalışır. Erken erişim sayfası geliştirme durumunu açıklar. Başvuru akışı, gerçek iletişim kanalı ve başvuru verilerinin işlenmesi kararlaştırıldığında eklenebilir.

| Planlanan MVP | Sonraki sürümler |
| --- | --- |
| Onaylı IP aralığında SNMP keşfi ve envanter | SNMP trap, syslog ve olay ilişkilendirme |
| SNMP v1/v2c/v3 polling, arayüz durumu, trafik ve zaman serisi | LLDP/CDP ile topoloji, SLA ve performans raporları |
| Eşik, alarm durum yönetimi, e-posta ve webhook | Telegram, Microsoft Teams ve çok müşterili yönetim |
| Tek müşteriyle pilot, yönetici ve salt okunur roller | Tenant başına kullanıcı, kota, yapılandırma ve veri izolasyonu doğrulaması |

## Bileşenler ve veri akışı

```text
Cihazlar  ← yerel SNMP/UDP 161 →  Self-hosted collector
                                         │
                               Dışarı yönlü HTTPS/443
                                         │
                                         ▼
Uygulama UI ← Platform API → PostgreSQL ← Toplama API'si
                                 │
                            Kural işçisi
                                 │
                          Bildirim kuyruğu
                                 │
                         E-posta / Webhook
```

- **Collector** için öneri Go ve yerel SQLite kuyruğu. Yönetici tek kullanımlık kayıt koduyla collector'ı bir çalışma alanı ve lokasyona kaydeder. Collector, kendi kimliğiyle HTTPS üzerinden sürümlü yapılandırma çeker, cihazları sorgular, gruplu ölçüm gönderir ve heartbeat ile son başarılı sorguyu bildirir. Platform üzerinden SNMP bağlantısı başlatılması gerekmez.
- **Platform** için öneri modüler Go servisi, PostgreSQL ve ayrı arka plan işçileri. Uygulama envanteri, arayüz geçmişini ve alarm günlüğünü aynı API üzerinden okur. MVP'de veritabanı kuyrukları yeterlidir. Yoğunluk arttığında ölçüm ve kuyruk iş yükü ayrı ayrı değerlendirilebilir.
- **Toplama sözleşmesi** sürümlü batch formatı ile `collector_id`, `batch_id`, ölçüm zamanları, cihaz ve arayüz kimlikleri, metrik ve kalite durumu taşır. Tenant kapsamı collector kimliğinden türetilir. Aynı collector/batch anahtarı tekrar geldiğinde önceki sonuç döner. Başarılı onaydan sonra yerel kayıt silinir. Kesintide kota ve son saklama süresi uygulanır, doluluk veya veri kaybı platform görünümünde işaretlenir.
- **Erişim** için TLS ve collector başına iptal edilebilir kimlik, yönetici ve salt okunur rolü, değişiklik günlüğü ve güvenli oturum çerezleri kullanılır. SNMP sırları collector tarafında şifreli saklanır, log veya telemetriye yazılmaz. Varsayılan SNMPv3 authPriv. Eski cihazlar için yönetici açıkça salt okunur v1/v2c profili seçebilir. Keşif, yönetici tarafından tanımlanan CIDR'ler ve hız sınırları ile yürütülür. Çalışma alanı kimliği ilk şemadan itibaren tablolara ve benzersizlik anahtarlarına dahil edilir.

## Ölçüm, alarm ve teslimat

- **Keşif ve polling.** İzinli aralıklarda yanıt veren cihazlar önce aday kaydı olur. Onaylanan cihazlar jitter, zaman aşımı ve collector başına eşzamanlılık limitiyle sorgulanır. v2c/v3 için GETBULK, v1 için GETNEXT kullanılır. Öncelikli metrikler arayüz operasyon durumu, In/Out octet sayaçları, hız ve uptime.
- **Trafik hesabı.** Geçerli iki örnek arasındaki octet farkı × 8 / geçen saniye. Varsa 64 bit sayaç kullanılır. Uptime veya discontinuity değişimi yeni başlangıç sayılır. 32 bit taşma yalnızca bağlantı hızı ve örnek aralığıyla açıklanabiliyorsa hesaplanır. Eksik veya şüpheli örnek boşluk olarak görünür. Arayüz kimliği yeniden keşifte doğrulanır; yeniden kullanılan ifIndex eski seriye otomatik bağlanmaz.
- **Veri modeli.** `workspaces, sites, collectors, devices, interfaces, metric_samples, alarm_rules, alarm_instances, alarm_events, notification_outbox, deliveries`. Örnekler zamana göre bölümlenir. Alarm anahtarı çalışma alanı, kural ve izlenen kaynağı kapsar. Pilot başlangıç varsayımı 60 saniye polling ve 30 gün ham veri. Pilot yük testi sonrası aralık ve saklama politikası güncellenir.
- **Alarm yaşam döngüsü.** Etkin eşik, ardışık örnek sayısı, normale dönüş eşiği ve bekleme süresi kuralda tanımlanır. Durum akışı normal → beklemede → açık → düzeldi. Veri kesilmesi için ayrı stale durumu tutulur. Geciken batch geçmiş grafiğe yazılabilir ve daha yeni alarm durumunu geri almaz. Alarm geçişi ve bildirim kaydı aynı veritabanı işlemi içinde yazılır.
- **Teslimat.** İşçi e-posta ve imzalı HTTPS webhook gönderir. Teslimatlar olay/kanal bazında ayrıştırılır. Geçici hatalarda üstel gecikmeyle yeniden denenir. Kalıcı hata teslimat geçmişinde görünür. Webhook alıcısına sabit olay kimliği gönderilir. Webhook çıkışı özel ve yerel adresleri, DNS yeniden çözümleme risklerini ve yönlendirmeleri kapsayan kısıtlarla korunur.

## Geliştirme sırası ve kabul ölçütleri

| Aşama | Uygulama | Tamamlanma ölçütü |
| --- | --- | --- |
| 1. Temel platform | Çalışma alanı veri modeli, oturum ve roller, collector kaydı, yapılandırma API'si | Yönetici collector kaydedip iptal edebilir. İptal edilen collector ölçüm gönderemez. Salt okunur rol değişiklik yapamaz. |
| 2. Keşif ve telemetri | Yerel keşif, üç SNMP sürümü, arayüz toplama, SQLite kuyruk ve batch işleme | Her sürüm pilot cihazı veya simülatörle doğrulanır. Ağ kesintisi sonrası batch'ler tekrar işlendiğinde çift örnek oluşmaz. Sayaç sıfırlaması trafik sıçraması üretmez. |
| 3. Uygulama görünümü | Envanter, öğrenilen arayüzler, collector sağlığı, trafik grafiği ve zaman aralığı | Bilinen sayaç verisi beklenen Mb/s değerini verir. Eksik örnekler grafikte boşluk olarak görünür. |
| 4. Alarm ve bildirim | Kurallar, alarm geçmişi, outbox, e-posta ve webhook | Eşik aşıldığında tek açık alarm oluşur. Normale dönünce kapanır. Geçici teslimat hatası yeniden denenir ve geçmişe kaydedilir. |
| 5. Kapalı pilot | Paketleme, yedekleme/geri yükleme, erişim testleri, pilot yük testi | 100 cihaz ve 2.000 arayüzlük test senaryosunda 60 saniyelik döngü 24 saat izlenir. Gecikme ve kuyruk büyümesi ölçülür. Yedekten geri yükleme ve sürüm geri dönüşü uygulanır. Pilot eşiği olarak döngülerin %95'inin bir sonraki döngüden önce tamamlanması hedeflenir. |

100 cihaz, 2.000 arayüz ve saklama değerleri mühendislik varsayımlarıdır. Bunlar yayımlanmış kapasite taahhüdü değildir. Pilot başlamadan cihaz matrisi, bildirim sağlayıcısı, veri saklama ve pilotun başarı ölçütleri kullanıcıyla teyit edilir.
