# Adana Koşusu

Taşköprü’den Kazancılar’a uzanan üç şeritli bir 3B koşu oyunu. 50 kuruşları topla, dolmuşların üstüne zıpla ve en uzun koşunla liderlik tablosuna gir.

## Yerelde oyna

Python 3.10 veya daha yeni bir sürümle proje kökünde çalıştır.

```sh
python3 server.py
```

[Oyunu tarayıcıda aç](http://127.0.0.1:8173/adana-kosusu.html). Telefonda sağa ve sola kaydırarak şerit değiştir, yukarı kaydırarak zıpla, aşağı kaydırarak eğil. Klavyede yön tuşlarını kullan.

Yerel sunucu oyuncuları SQLite ile saklar. Aynı tarayıcı oyuncu anahtarını hatırlar. Tarayıcı verilerini silmeden önce **Ayarlar → Hesabımı yedekle** üzerinden tek kullanımlık kurtarma kodunu al. Kodu kimseyle paylaşma. Yeni cihazda isim ekranından **Hesabımı geri getir** seçeneğini kullan. Kodu kullandıktan sonra yenisini oluştur.

İki cihaz da elindeyse **Başka cihaza aktar** ile 10 dakikalık kod oluşturabilirsin. Bu işlem ilk cihazdaki oturumu açık tutar. Her kod türünde yalnızca en son oluşturulan kod geçerlidir.

## Yayın ve test

`node build.mjs` tarayıcı dosyalarını `public/` altında toplar. Kayıt, mağaza ve liderlik tablosu için Vercel’de Python API’sini ve ayrı bir PostgreSQL veritabanını da yapılandır. Bağlantı adresini Vercel’de `DATABASE_URL` olarak tanımla.

[Kurulum, testler ve model üretimi](BASLAT.md)
