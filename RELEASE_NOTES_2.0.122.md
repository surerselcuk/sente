# senteio 2.0.122 Sürüm Notları

Bu sürüm, web-gui testlerinin başında grid temizliği sırasında zaman zaman alınan `[killAllSessionsOnGrid] [Timeout] Kill all sessions on grid` hatasını giderir.

## Hata Düzeltmeleri

### Grid temizliği artık testi düşürmüyor (`killAllSessionsOnGrid`)
Yeni oturum açılmadan önce grid'deki eski oturumlar kapatılır. Önceki bir koşudan kilitli kalan bir tarayıcı oturumu `quit()` çağrısına cevap vermediğinde işlem 30 sn'lik süreye takılıyor ve test failed oluyordu.

- Her oturum önce `quit()` ile kapatılır; 10 sn içinde kapanmazsa `DELETE /session/<id>` ile kapatılır.
- Oturumlar paralel kapatılır; birkaç kilitli oturum olsa da toplam süre ~20 sn ile sınırlıdır.
- Grid durumu (`/status`) 10 sn zaman aşımıyla okunur ve grid'deki **tüm node'lar** dolaşılır (önceden yalnızca ilk node).
- Temizlik tamamlanamazsa test düşürülmez: `Grid temizliği tamamlanamadı, devam ediliyor` uyarısı yazılır ve oturum açılmaya devam edilir. Grid gerçekten erişilemezse hata driver oluşturma adımında alınır.
- Hata bloğunda tanımsız değişkenin loglanması hatası giderildi.
