# Adana Koşusu

## Bilgisayarda çalıştırma

Klasörde Python 3.10 veya üstüyle `python3 server.py` çalıştır ve [oyunu aç](http://127.0.0.1:8173/adana-kosusu.html?v=seyhan23). Model, ses ve tarayıcı dosyaları hazır. Kayıtlar yerel SQLite veritabanında tutulur. Güncelleme sırasında `.game-data` klasörünü koru.

Oyuncu anahtarı tarayıcıda saklanır. Başka bir tarayıcıya geçmeden veya site verilerini silmeden önce Ayarlar’dan bir kurtarma kodu al. İsim ekranındaki “Hesabımı geri getir” seçeneği aynı sunucuda kayıtlı oyuncuyu açar. İki cihaz da elindeyse 10 dakikalık aktarım kodu kullanabilirsin. Her iki kod da tek kullanımlıktır. Herkese açık sıralamada görünecek bir takma ad seç.

## Vercel

1. Arşivi aç. Proje kökü `vercel.json`, `build.mjs` ve `api` klasörünün bulunduğu dizindir. Bu dizini özel bir Git deposundan Vercel’e aktarabilir veya klasörde Vercel CLI ile `vercel login` ve `vercel link` çalıştırabilirsin. Hazır ayar olarak **Other** seç.
2. Yalnızca bu oyuna ait boş bir PostgreSQL veritabanı bağla. Vercel proje ayarlarında **Environment Variables** bölümüne SSL kullanan bağlantı adresini `DATABASE_URL` adıyla ekle. `POSTGRES_URL` da desteklenir. Sağlayıcının havuzlu bağlantısını tercih et. Preview ve Production için farklı veritabanları kullan. Bağlantı bilgisini kaynak dosyalara yazma.
3. Yayın ayarlarını `vercel.json` belirler. Derleme komutu `node build.mjs`, çıktı dizini `public` olur. Python işlevi `api/game.py` ve bağımlılıkları da dağıtıma girmeli. Sadece public klasörünü yüklemek kayıtları çalıştırmaz. İlk profil isteği tablo ve indeksleri oluşturur. İlk bağlantıda tablo ve indeks oluşturma yetkisi gerekir.
4. Önizlemeyi `vercel` ile oluştur. Ana sayfada bir takma ad gir, koş, ana menüye dön ve sayfayı yenile. Rekor, cüzdan ve liderlik sırasını kontrol et. İkinci tarayıcı profilinde başka bir adla sıralamayı doğrula. Satın alınan eşyayı tekrar giyerken ikinci kez para kesilmediğini kontrol et.
5. Önizleme başarılıysa ve Production veritabanı tanımlıysa `vercel --prod` ile yayınla. Bağlantı değişirse yeniden dağıt. Canlı oyunu kalıcı alan adından paylaş. Yerel oyuncular ve test kayıtları paketin dışındadır.

Liderlik her oyuncunun en uzun koşusunu listeler. Eşit mesafelerde ad, ardından kalıcı oyuncu kimliği sıralamayı belirler. İlk 50 dışında da kişisel sıra görünür. Aynı koşunun tekrar gönderilmesi ikinci ödül kazandırmaz. Sunucu süre, konum, hız ve ödül sınırlarını denetler. Oyun tarayıcıda simüle edildiği için bu kontroller hileyi tamamen önlemez. Yoğun trafik öncesinde istek sınırlarını, işlev kullanımını ve veritabanı boyutunu izle.

## Geliştirme ve test

- `python3 tests/release.py` geçici SQLite dosyasında çalışır. PostgreSQL testi için yalnızca tek kullanımlık, boş bir test veritabanının adresini `DATABASE_URL` değişkenine ata. Sanal ortamda `python3 -m pip install -r requirements.txt` ardından `ADANA_TEST_DB=temporary python3 tests/release.py --pg` çalıştır. Test örnek oyuncular yazar.
- `node tests/story.cjs`, `node tests/durak.cjs` ve `node tests/legacy.cjs` komutları açılışları, araçları ve eski parkurları sınar.
- `node build.mjs` tarayıcı kodunu paketler. Ana sayfa ve eski `/adana-kosusu.html` adresi aynı oyunu açar.
- Ses dosyaları hazır gelir. Sesleri yeniden üretmek için edge-tts ve internet bağlantısıyla `python3 art/build_voices.py` çalıştır. Türkçe Ahmet ve Emel sesleri kullanıldı. “Lülülü!” ayrı bir kayıttır.

## Karakter atölyesi

Mağazada karakteri sürükleyerek döndür, ayrıntıları görmek için **Yakınlaş** düğmesini kullan. Bir ürün seçmek yalnızca önizlemeyi değiştirir. Formayı bir aksesuarla birlikte giyebilirsin. Fiyatlar `gamecore.py` içindeki `SHOP_TL` ve `HERO_TL` tablolarında lira olarak düzenlenir. Sunucu her 1 ₺ için iki adet 50 kuruş sayar. Daha önce açılan karakterleri seçmek ve satın alınan eşyaları tekrar giymek ücretsizdir.

Blender'da **Dosya → İçe Aktar → glTF 2.0** ile `art/raw/Adana-Atolye.glb` dosyasını aç. Beş karakter yan yana, kendilerine özel aksesuarlarla görünür. İsteğe bağlı `art/tailor/blender.py` betiği bu sahneyi yeni bir Blender oturumunda koleksiyonlara ayırıp kaydetmek içindir. Betik sahneyi sıfırlar. Açık bir çalışma içinde çalıştırma.

Oyun için tüm çanta ve fular çeşitleri de `art/raw/mahalle.glb` ve `art/raw/usta.glb` içinde yer alır. Bu iki dosyada karakterler aynı başlangıç konumunu kullanır. Bir karakteri incelerken diğerlerini ve kullanılmayan aksesuarları gizle. Parçalar eklem noktalarına göre hareket eder. Koşu animasyonu `art/motion.js` içinde, formalar ikinci UV katmanıyla `art/wardrobe.js` içinde üretilir. GLB sahnesinde oyun kodu çalışmaz.

Hazır dosyalarla oynarken aşağıdaki işlemler gerekmez. Model kaynaklarında değişiklik yaptığında proje kökünde Node 22 ile çalıştır.

```sh
npm install --no-save three@0.187.0 esbuild meshoptimizer@1.0.1
npx esbuild art/tailor/build.js --bundle --platform=node --outfile=node_modules/atelier.cjs
node node_modules/atelier.cjs
node art/pack-models.mjs
npx esbuild tests/fit.js --bundle --platform=node --outfile=node_modules/fit.cjs
node node_modules/fit.cjs
npx esbuild art/world.js --bundle --minify --outfile=assets/world.js
node build.mjs
```

Değişen modelin önbellek sürümünü HTML ve yükleyicide birlikte güncelle. `art/build_cast.py` ve `art/build_jerseys.py` eski karakter sürümüne aittir.

## Yiyecekler ve 50 kuruş

[3D koleksiyon](http://127.0.0.1:8173/assets/sofra.html) oyunla aynı modelleri gösterir. Düğmelerle veya sağ ve sol ok tuşlarıyla model seçebilirsin. Sürükleyerek çevirebilirsin. Sayfa hesap bilgisi istemez ve kayıtları değiştirmez.

Blender'da `art/raw/adana.glb` dosyasını içe aktardığında altı nesne yan yana görünür. Kullanılan doku dosyanın içine gömülüdür. `assets/adana.glb` oyuna gönderilen sıkıştırılmış sürümdür. Cüzdan ve toplama animasyonu aynı çizimden üretilen `assets/kurus.png` dosyasını kullanır.

Yalnızca model tasarımını değiştirirken aşağıdaki komutlar gerekir. Yazı biçimi için Arial Black, yoksa sistemin kalın yazı tipi kullanılır.

```sh
npm install --no-save three@0.187.0 esbuild meshoptimizer@1.0.1 @napi-rs/canvas@0.1.80
npx esbuild art/sofra/build.js --bundle --platform=node --external:@napi-rs/canvas --outfile=node_modules/sofra.cjs
node node_modules/sofra.cjs
node art/pack-models.mjs
npx esbuild art/world.js --bundle --minify --outfile=assets/world.js
node build.mjs
node tests/sofra.cjs
```

Yeni modeller için `art/sofra` dizinini kullan. Eski `art/build_models.py` betiği önceki sürümü üretir.

## Hatlar

[7C, 8A, 8B ve Cemalpaşa önizlemesi](http://127.0.0.1:8173/assets/sofra.html?hatlar=1) parkurdaki araçları aynı kaynaktan oluşturur. Modeli sürükleyerek çevirebilirsin. Gövde, cam, kapı, plaka ve tabelaları düzenlemek için `art/fleet.js`, yola yerleşim için `art/boulevard.js` dosyasını kullan. Otobüs ve dolmuşun uzunluğu ile tavan yüksekliği `assets/transit.js` dosyasından gelir. Değişiklik sonrasında `npx esbuild art/world.js --bundle --minify --outfile=assets/world.js` ve `node build.mjs` komutlarını çalıştır.

## Seyhan ve Taşköprü

[Köprü ve evler](http://127.0.0.1:8173/assets/sofra.html?kopru=1) sayfasında nehirden, köprü üstünden ve kıyıdan bakabilirsin. [Muzlu süt](http://127.0.0.1:8173/assets/sofra.html?model=muzluSut) koleksiyonda ve Kazım Büfe tezgâhında yer alıyor.

`art/seyhan.js` köprüyü, kıyı duvarını, evleri, ağaçları ve zemin dokularını oluşturuyor. `art/world.js` bu modelleri parkura yerleştiriyor. Taşköprü bölümünün 86–222 m aralığına 14 kemer sığıyor. Uzunluk ve genişlik oynanış için ölçeklendi. Uzak manzara görsel olarak kaldı. `node tests/seyhan.cjs` virajları ve yol ayrımlarını kontrol eder.

Mimari referanslar [Adana İl Kültür ve Turizm Müdürlüğü](https://adana.ktb.gov.tr/TR-231180/adana-tas-kopru.html) ve [Kültür Portalı](https://www.kulturportali.gov.tr/turkiye/adana/kulturenvanteri/sivil-mimarlik-ornegi967933).

## 2.0 yerel önizleme

`node build.mjs` ile statik paketi üret. `python3 server.py --built --port 8261 --db .game-data/v2-test.sqlite` ile yalnızca yerel paket üzerinde çalış. Kaynaklar için --built seçeneğini çıkar. Vercel dağıtımı veya Git gönderimi gerekmez.

- Ana menüdeki test, 50 sorudan 10 tane seçer. `/?test=01` doğrudan testi açar. Tarayıcının sesli okuma özelliğini ve PNG paylaşma veya indirmeyi kullanır.
- Yarışlar ve mağaza menüsünden Garaj açılır. Sürüş 15 saniye sürer. Skor yerel cihazda kalır ve koşu cüzdanına yazılmaz. Plaka, boya ve spor paketi hesaba bağlanır.
- Liderlikte 15 ilçe, Tribün'de altı okul bulunur. Seçim İstanbul saatine göre pazartesi yenilenir. Önceki haftanın kazananı Tribün'den Altın 01 formasını alır.
- Başvuruda oyuncu izni zorunludur. Görsel tarayıcıda kare kesilip 224 piksel JPEG'e çevrilir. Onaylanan portrenin ve kullanıcı adının yer aldığı forma seçilen mevcut koşucuya uygulanır. Bağımsız karakter modellemesi ayrı bir sanat çalışmasıdır. Ret fotoğrafı siler. Geri çekme başvuru kaydını kaldırır.
- Yönetim için /yonetim.html kullanılır. ADANA_ADMIN_KEY ortam değişkeni tanımlanmadığında işlemler kapalıdır. Anahtarı en az 32 karakterlik rastgele bir değer olarak sunucuda tut. Koda, HTML'e veya bağlantıya yazma. Yerel deneme için anahtarı terminalde `export ADANA_ADMIN_KEY="$(openssl rand -hex 32)"` ile oluşturup aynı terminalden sunucuyu çalıştır. macOS'te `printf '%s' "$ADANA_ADMIN_KEY" | pbcopy` panoya kopyalar. Bu anahtarı canlıda tekrar kullanma.
- Promosyonlar hesap başına bir kez kullanılır. Toplam adet 1 ise kod tüm hesaplar arasında tek kullanımlıktır. Etkinlik ve reklam yeni koşu başında okunur. Instagram istatistiği oyun içi tarayıcı, yönlendiren alan veya `?utm_source=instagram` ile o gün tanınan tekil oyuncuları sayar. Takip durumunu denetlemez.
- 8. parkur sürümü öncekilerin yarış kayıtlarını değiştirmez. Şehir modelleri ve ilçe yerleşimi stilizedir. Yeni 3B içerik için `npx esbuild art/world.js --bundle --minify --outfile=assets/world.js` çalıştır, ardından statik paketi yenile.
- Testler için `python3 tests/release.py`, `python3 tests/v2.py`, `node tests/fit.js` ve tests dizinindeki tüm .cjs dosyalarını çalıştır. --pg yalnızca tek kullanımlık test veritabanında kullanılmalıdır. Yayın öncesinde bağımsız test veritabanını, anahtarları, başvuru metnini ve mobil performansı ayrıca kontrol et.

## Konum servisi ve kapasite kontrolü

Vercel API için isteğe bağlı `ADANA_REDIS_URL` bir Redis TLS bağlantı adresidir. Sunucu dışında paylaşma. Her ortam için ayrı Redis kullan. Redis'in Lua betiklerine ve sıralı kümelere izin verdiğini doğrula. Konum ve oyuncunun oyunda görünen adı kısa süreliğine Redis'e gider. Hesaplar, bitiş sonuçları, puanlar ve satın almalar PostgreSQL'de kalır. Redis bağlantı hatasında süreç 10 saniye SQL kullanır. Geçişte bazı rakipler bir sonraki konum güncellemesine kadar görünmeyebilir. Ayar yoksa SQL kullanılır. SQLite geliştirme sunucusu eski yolu kullanmaya devam eder.

Genel, günlük ve haftalık sıralamaların ortak satırları işlem başına en fazla 5 saniye tutulur. Her istekte oyuncuya ait satır yeniden işaretlenir. Bitiş ve isim işlemlerinde ilgili süreç önbelleği temizlenir. Ayrı sunucu örneklerinde kısa süreli fark olabilir.

Bölge ayarını değiştirmeden önce Vercel işlevi, Neon ve Redis konumlarını karşılaştır. Canlı ortamdan ayrı bir önizlemede giriş, koşu başlangıcı, bitiş, liderlik ve düello sürelerini birlikte ölç. İstek ve veri aktarımı kotalarını ayrıca izle. Redis eklemek Vercel istek sayısını düşürmez.

### Testi tekrarlama

Bağımlılıkları requirements.txt ile kur. Yalnızca atılabilir bir yerel PostgreSQL veya PGlite sunucusunu 127.0.0.1 üzerinde 55482 portunda, Redis'i 56382 portunda kullan. Test verisi sentetiktir. Test kendine özel bir şema oluşturur ve Redis'te 14 numaralı veritabanını kullanır.

- `ADANA_TEST_DB=temporary python3 tests/load_local.py` SQL yolunu ölçer.
- `ADANA_TEST_DB=temporary python3 tests/load_local.py --redis` Redis yolunu ölçer.
- `ADANA_TEST_DB=temporary python3 tests/load_local.py --redis --sustain` her mod için yaklaşık 30 saniye 1.000 oyuncu trafiği üretir.

14 Aralık 2026 ölçümlerinde PGlite 0.6.3, pglite-socket 0.3.4 ve Redis 7.4.2 kullanıldı. tests/load-results.json içindeki p50 ve p95 milisaniyedir. Ölçüm planlanan istek zamanından WSGI yanıtına kadar kuyruk süresini kapsar. late alanı 3,5 saniyeyi aşan istek sayısıdır. Kısa testte her oyuncu üç güncelleme yollar. Her mod tek başına çalışır. Eski düello ölçümünü tekrarlamak için `--legacy` (0,57 sn) kullanılır. Güncel testte normal tur ve yakın düello 1,71 sn, uzak düello `--duel --far` ile 2,85 sn aralıkla çalışır. 24 iş parçacığı ve üç veritabanı bağlantısı kullanılır. İnternet, soğuk başlatma, Vercel ve Neon limitleri, giriş ve bitiş yoğunluğu ile grafik performansı bu ölçümün dışındadır.
