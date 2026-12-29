# ReelHeist Örnek Site Paket Deposu (`reelheist-sites`)

Bu klasör, ReelHeist eklentisinin **Site Depoları** bölümüne eklenebilen örnek bir imzalı site paket deposudur. İçerisinde altı site paketi yer alır:

- [`packs/dizipal.json`](packs/dizipal.json) — Dizipal (`dizipal*.com`) başlık/sezon/bölüm ayrıştırma, oynatıcı tetikleme ve DevTools koruma kuralları
- [`packs/hdfilmcehennemi.json`](packs/hdfilmcehennemi.json) — HDFilmCehennemi (`hdfilmcehennemi.is`, `.nl`, `.com` vb.) film/dizi ayrıştırma, `data-src` oynatıcı tetikleme ve DevTools koruma kuralları
- [`packs/tranimeizle.json`](packs/tranimeizle.json) — TR Anime İzle (`tranimeizle.live`, `.io`, `.net` vb.) anime/bölüm ayrıştırma, kaynak listesinden oynatıcı tetikleme ve DevTools koruma kuralları. Site notları için aşağıya bakın.
- [`packs/dizilla.json`](packs/dizilla.json) — Dizilla (`dizilla.la`, `.com`, `.club` vb.) dizi/sezon/bölüm ayrıştırma, "Bölümü başlat" düğmesiyle oynatıcı tetikleme ve DevTools koruma kuralları. Site notları için aşağıya bakın.
- [`packs/liderfilm.json`](packs/liderfilm.json) — LiderFilm (`liderfilmizle.vip`, `.nl`, `.com`) dizi/bölüm ve film ayrıştırma, kapak görseliyle oynatıcı tetikleme, iki ön reklamı geçme ve DevTools koruma kuralları. Site notları için aşağıya bakın.
- [`packs/dizilab.json`](packs/dizilab.json) — Dizilab (`dizilab.cc`) dizi/sezon/bölüm ayrıştırma kuralları. Site notları için aşağıya bakın.

## Klasör Yapısı

```text
reelheist-sites/
├── repo.json                     # Depo üstverisi ve Ed25519 açık anahtarı (publicKey)
├── index.json                    # Paket dizini ve SHA-256 özetleri (otomatik üretilir)
├── repo-private.pem              # Ed25519 özel imzalama anahtarı (GİZLİ — git'e eklenmez!)
├── .gitignore                    # repo-private.pem dosyasını dışlar
├── packs/
│   ├── dizipal.json              # Dizipal site paketi
│   ├── dizipal.json.sig          # Ed25519 imzası (otomatik üretilir)
│   ├── hdfilmcehennemi.json      # HDFilmCehennemi site paketi
│   ├── hdfilmcehennemi.json.sig  # Ed25519 imzası (otomatik üretilir)
│   ├── tranimeizle.json          # TR Anime İzle site paketi
│   ├── tranimeizle.json.sig      # Ed25519 imzası (otomatik üretilir)
│   ├── dizilla.json              # Dizilla site paketi
│   ├── dizilla.json.sig          # Ed25519 imzası (otomatik üretilir)
│   ├── liderfilm.json            # LiderFilm site paketi
│   ├── liderfilm.json.sig        # Ed25519 imzası (otomatik üretilir)
│   ├── dizilab.json              # Dizilab site paketi
│   └── dizilab.json.sig          # Ed25519 imzası (otomatik üretilir)
└── test/
    └── packs.test.mjs            # Paket doğrulama ve ayrıştırma testleri
```

## Site Notları

### HDFilmCehennemi (`hdfilmcehennemi`)

- **Adres:** Site Aralık 2026'da `www.hdfilmcehennemi.is` adresine taşındı; paketin 1.0.1 sürümü bu adresi tanır. `.com`, `.ws` ve `.la` adresleri yeni adrese yönlenir.
- **Bot kontrolü:** Site, Cloudflare denetimi kullanır. ReelHeist bu denetimi **geçmez**; sayfa denetim gösterirse tarayıcıda kendiniz bir kez geçin.

### TR Anime İzle (`tranimeizle`)

- **Adres yapısı:** Dizi sayfası `/anime/<ad>-izle` (ör. `/anime/Ranma-2024-izle-1`), bölüm sayfası `/<ad>-<n>-bolum-izle` (ör. `/ranma-2024-1-bolum-izle`). İlk sezonun adreslerinde sezon numarası yoktur; paket bu bölümleri 1. sezon sayar. Sonraki sezonlar ayrı dizi sayfalarıdır (`/anime/Ranma-2024-2-sezon-izle-1`) ve bölüm adresleri `-2-sezon-` parçası taşır.
- **Bölüm listesi dizi sayfasındadır.** Bölüm sayfasında yalnızca "Sonraki Bölüm" bağlantısı bulunur. Sezon indirme ve "Diziyi takip et" için eklenti menüsünü **dizi sayfasında** (`/anime/...`) açın. Eklenti, bölüm listesi olan dizi sayfasında sezon kutusunu da gösterir (0.4.1 sonrasındaki sürümler).
- **Bot kontrolü:** Site, dizi ve bölüm sayfalarını ilk ziyarette `/api/CaptchaChallenge/...` adresine yönlendirir ve bir resim seçme testi (IconCaptcha) ister. Test, oturum çerezi (`.AitrWeb.Session`, tarayıcı kapanınca silinir) ile geçilir. ReelHeist bu testi **çözmez**; testi tarayıcıda kendiniz bir kez çözün. Eklentinin çözücü penceresi aynı tarayıcı profilini kullandığı için sezon indirme ve takip denetimi çözülmüş oturumla çalışır. Tarayıcıyı yeniden başlattıktan sonra siteyi bir kez açıp testi tekrar geçin; aksi halde takip denetimi bölüm listesi bulamaz ve kart "boş" hatası gösterir, bir sonraki denetimde kendini toparlar.
- **Yetişkin içerik uyarısı:** Bazı dizi sayfaları "Sayfaya devam et / Sayfadan çık" pencereli bir yaş onayı gösterir. Onay, `age_verified` çerezine 365 gün yazılır. Paket bu onayı **otomatik vermez**; pencereyi kendiniz bir kez onaylayın. Pencere açıkken sayfa yine de bölüm listesini içerir, takip ve sezon bulma bundan etkilenmez.
- **Oynatıcı:** Bölüm sayfası kaynak listesini (`#sourceList`) sayfa yüklendikten sonra çeker; oynatıcı ancak bir kaynağa tıklanınca gelir. Paket, hiçbir kaynak seçili değilken listenin ilk kaynağına tıklar ve JWPlayer'ın oynat düğmesine basar. Sitenin kendi oynatıcısı (`AitrVip`) HLS (`.m3u8`) akışı verir.
- **Gizli tuzak bağlantı:** Dizi sayfasında `/icerik-denetim-...-1-bolum-izle` gibi gizli bir bot tuzağı bağlantısı bulunur. Paketin dizi anahtarı eşleşmesi bu bağlantıyı bölüm listesine almaz; eklenti bu adrese gitmez.

### Dizilla (`dizilla`)

- **Adres yapısı:** Bölüm sayfası `/<ad>-<sezon>-sezon-<bölüm>-bolum` (ör. `/mobland-2-sezon-9-bolum`). Bazı adreslerin sonunda bir ek bulunur: `/breaking-bad-1-sezon-1-bolum-c02`. Sezon sayfası `/<ad>-<sezon>-sezon` (ör. `/mobland-1-sezon`), dizi sayfası `/dizi/<ad>` (ör. `/dizi/mobland`, `/dizi/from-c03`). Paket `-cNN` eklerini dizi adından çıkarır.
- **Sezon indirme ve takip için bölüm sayfasını veya sezon sayfasını kullanın.** Bu iki sayfa, sezonun bütün bölüm bağlantılarını sayfa açılınca içerir. Dizi sayfası bölüm listesini yalnızca "Bölümler" sekmesine tıklayınca ve yalnızca seçili sezon için gösterir. Ayrıca dizilerin yaklaşık %3'ünde dizi sayfasının adı bölüm adresleriyle eşleşmez (ör. `/dizi/breaking-bad-2` ile `/breaking-bad-1-sezon-1-bolum-c02`). Bu dizilerde dizi sayfası bölüm bulmaz.
- **Takip sınırı:** Bölüm ve sezon sayfaları yalnızca kendi sezonlarının bölümlerini gösterir. Bu yüzden takip, aynı sezona eklenen yeni bölümleri bulur; yeni bir sezonu bulmaz.
- **Oynatıcı:** Bölüm sayfası, "Bölümü başlat" (`button.pvhit`) düğmesine basılınca `four.pichive.online/iframe.php?v=...` çerçevesini yükler. Paket bu düğmeye basar. Site sayfaları Next.js ile pushState kullanarak değişir.
- **Ağ engeli:** `pichive.online` sunucusu bazı ev internet bağlantılarının IP adreslerini Cloudflare ile engeller ("Sorry, you have been blocked"). Bu durumda video tarayıcıda da oynamaz ve ReelHeist akışı yakalayamaz. Başka bir ağ (ör. mobil veri) kullanın.

### LiderFilm (`liderfilm`)

- **Adres yapısı:** Bölüm sayfası `/dizi/<ad>/sezon-<sezon>/bolum-<bölüm>` (ör. `/dizi/nip-tuck/sezon-1/bolum-1`), dizi sayfası `/dizi/<ad>`, film sayfası `/<ad>` (ör. `/tron-ares`). Site Aralık 2026'da `liderfilmizle.vip` adresine taşındı; paketin 1.0.1 sürümü bu adresi tanır.
- **Bölüm listesi:** Bölüm sayfası kendi sezonunun bütün bölümlerini ve diğer sezonların ilk bölümlerini içerir. Dizi sayfası yalnızca ilk sezonun bölümlerini içerir. Sezon indirme ve takip için o sezonun bir bölüm sayfasını kullanın. Takip, aynı sezona eklenen yeni bölümleri bulur.
- **Dizi oynatıcısı:** Kapak görseline (`#videoCover`) basılınca `play.liderfilm.cc/embed-...` çerçevesi, onun içinde de asıl oynatıcı çerçevesi (ör. `x.ag2m5.cfd`) yüklenir. Asıl oynatıcı önce iki ön reklam (MP4) gösterir. Paket reklamın oynat düğmesine (`#custom_preroll_playbtn`) ve 3 saniye sonra çıkan "Reklamı Geç" düğmesine (`#custom_preroll_skip`) basar. İki reklamdan sonra Playerjs HLS (`.m3u8`) akışını yükler. Reklam dosyaları kaynak listesinde kısa video olarak görünür; ReelHeist en uzun akışı seçer.
- **Film oynatıcısı:** Kapak görseline basılınca `play.liderfilm.cc/vod/...` çerçevesi (JW Player) yüklenir ve reklamsız HLS akışı verir. Sunucu, ana çalma listesinin her okunuşunda alt listelere yeni adres yazar. Alt listeleri kaynak listesinden gizleyen düzeltme 0.4.3 sonrasındaki eklenti sürümlerindedir.
- **Eklenti sürümü:** Sezon indirme (çözücü penceresi) için 0.4.3 sonrasındaki bir eklenti sürümü gerekir. Eski sürümler bölüm listesindeki oynat simgelerine basar ve sayfa başka bir bölüme gider.

### Dizilab (`dizilab`)

- **Adres yapısı:** Bölüm sayfası `/<ad>-<sezon>-sezon-<bölüm>-bolum/` (ör. `/emily-in-paris-1-sezon-1-bolum/`), dizi sayfası `/dizi/<ad>/`. Adreslerin bir kısmı bir kodla biter: `/dizi/dexter-resurrection-hah-317/`, `/dexter-resurrection-1-sezon-1-bolum-zwq-9422/`. Site bu kodun harflerini zaman zaman değiştirir ve eski adresi yenisine yönlendirir. Paket kodu dizi adından çıkarır; bu yüzden kuyruktaki eski adresler de çalışır.
- **Sezon indirme ve takip:** Dizi sayfası da bölüm sayfası da bütün sezonların bölüm bağlantılarını içerir. Sitedeki 1.566 dizinin 45'inde (yaklaşık %3) dizi sayfasının adı bölüm adresleriyle eşleşmez (site haritası, 2026-12-29). Bu dizilerde **bölüm sayfasını** kullanın.
- **Oynatıcı:** Oynatıcı sayfayla birlikte yüklenir ve tıklama istemez. `ksdpictures.site` oynatıcısı 720p HLS akışı ile Türkçe ve İngilizce altyazı verir. `yabancidizim.com/psource` oynatıcısı `video.twimg.com` akışını kullanır; bu sunucu yabancı `Referer` başlığını reddeder. Bu oynatıcı ReelHeist 0.4.5 veya sonrasını ister.
- **Çalışmayan bölümler:** Eski bölümlerin bir kısmı `yabancidizim.com/vplayer` oynatıcısını kullanır ("KC Player", ör. Arrow, Modern Family). Bu sunucu oynatıcıyı `403` ile reddeder ("İzin verilmiyor."); eklentisiz test tarayıcısında da video açılmadı (2026-12-29). ReelHeist 0.4.5 bu bölümleri birkaç saniye içinde "Site bu bölümün oynatıcısını reddetti" hatasıyla geçer.

## Paketleri Güncelleme ve İmzalama

`packs/*.json` içinde bir değişiklik yaptıktan veya yeni bir site ekledikten sonra dizini ve imzaları yeniden üretmek için proje kök dizininden:

```powershell
node tools/pack-sign.js build reelheist-sites
```

Testleri çalıştırmak için:

```powershell
node --test reelheist-sites/test/packs.test.mjs
```

## Eklentiye Ekleme

ReelHeist eklentisinde **Ayarlar → Site Depoları** bölümüne aşağıdaki adresi yapıştırıp **Ekle** düğmesine basın ve parmak izini onaylayın:

```text
https://raw.githubusercontent.com/ergulburak/reelheist-sites/main
```

## Depoyu Yayınlama veya Yerelde Kullanma

1. **GitHub / Web Üzerinde Yayınlama:**
   `repo-private.pem` **hariç** (`repo.json`, `index.json`, `packs/*.json`, `packs/*.json.sig`) dosyalarını ayrı bir GitHub deposuna veya GitHub Pages'e yükleyin. Eklentide **Ayarlar → Site Depoları** bölümüne deponun HTTPS kök adresini (ör. `https://kullanici.github.io/reelheist-sites`) yapıştırıp parmak izini onaylayın.
2. **Yerelde Test Etme (`127.0.0.1`):**
   ```powershell
   node -e "const http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve('reelheist-sites');http.createServer((req,res)=>{const f=path.join(root,req.url.split('?')[0]);if(fs.existsSync(f)&&fs.statSync(f).isFile()){res.writeHead(200,{'Access-Control-Allow-Origin':'*'});fs.createReadStream(f).pipe(res);}else{res.writeHead(404);res.end();}}).listen(8787,'127.0.0.1',()=>console.log('Site deposu hazir: http://127.0.0.1:8787'));"
   ```
   Ardından eklentide **Ayarlar → Site Depoları** kısmına `http://127.0.0.1:8787` adresini ekleyebilirsiniz.
