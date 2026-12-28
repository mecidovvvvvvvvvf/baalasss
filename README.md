# Nurcan — 3D Nağıl Xatirə Oyunu

Three.js / WebGL texnologiyası ilə hazırlanmış, həm kompüterdə, həm də telefonda işləyən romantik 3D brauzer oyunu. Bütün 3D kitabxana (`vendor/three/`), placeholder şəkillər və prosedur səs sistemi layihənin daxilindədir — **internet bağlantısı tələb etmir**.

---

## 1. Layihə Strukturu

```text
nurcan-game/
├── index.html              # Əsas səhifə, menyu, modallar və mobil idarəetmə
├── css/style.css           # Krem-bej romantik dizayn və animasiyalar
├── config/memories.js      # ★ Bütün mətnlər, tarixlər, məktub və şəkil yolları
├── vendor/three/           # Daxili Three.js 0.178.0 + Reflector (real güzgü)
├── assets/photos/          # Şəkillər (couple_portrait, memory_01..10, strip_01..02)
├── js/
│   ├── main.js             # Oyun dövrü, yaddaşa yazma, fizika və qarşılıqlı təsirlər
│   ├── audio.js            # Web Audio musiqi qutusu, ayaq səsi, qapı, kağız, atəşfəşanlıq
│   ├── textures.js         # Prosedur teksturalar (parket, suvaq, xalça, lövhələr)
│   ├── environment.js      # Ağ-bej nağıl evi, çiçəkli bağça, ulduzlu gecə, ay, qapı
│   ├── interior.js         # Giriş zalı, real vaxt güzgüsü, əyri xatirə dəhlizi, final zalı
│   ├── gallery.js          # Çərçivəli şəkillər, asılmış foto lentlər, tarix lövhələri
│   ├── props.js            # Məktub masası, musiqi qutusu, kitab, ayıcığ, hədiyyə və üzük qutusu
│   ├── character.js        # Nurcan 3D obrazı (ağ libas, göz qırpma, emosiyalar) və 1-ci şəxs əlləri
│   ├── particles.js        # Parıltılar, atəşböcəkləri, ürək konfeti və atəşfəşanlıq
│   └── cinematics.js       # Açılış, qapı keçidi, hədiyyə/üzük açılışı və final kinematiği
├── start_windows.bat       # Windows üçün bir kliklə işə salma faylı
└── start_mac_linux.sh      # macOS / Linux üçün işə salma faylı
```

---

## 2. Lazım Olan Proqramlar

- **Müasir brauzer**: Google Chrome, Microsoft Edge, Firefox və ya Safari (WebGL dəstəyi ilə).
- **Lokal HTTP server** (ES modullar `file://` üzərindən deyil, `http://localhost` üzərindən işləyir):
  - **Python 3** (tövsiyə olunur): [python.org/downloads](https://www.python.org/downloads/) — Windows quraşdırarkən **"Add Python to PATH"** seçimini işarələyin.
  - *Və ya* **Node.js**: [nodejs.org](https://nodejs.org/).
- Şəkilləri və mətnləri dəyişmək üçün: **VS Code** və ya istənilən mətn redaktoru (Notepad++).
- 3D obrazı gələcəkdə referans şəkillərdən yenidən modelləşdirmək üçün: **Blender** ([blender.org](https://www.blender.org/)).

---

## 3. Windows-da İşə Salma Təlimatı

1. `Nurcan_3D_Memory_Game.zip` arxivini istədiyiniz qovluğa çıxarın (məsələn, `Desktop\nurcan-game`).
2. Qovluğun içindəki **`start_windows.bat`** faylına iki dəfə klikləyin.
3. Brauzer avtomatik olaraq `http://localhost:8080` ünvanını açacaq.

**Alternativ (Terminal / PowerShell ilə):**
```powershell
cd C:\Users\Istifadeci\Desktop\nurcan-game
py -m http.server 8080
```
Sonra brauzerdə `http://localhost:8080` açın.

---

## 4. Telefonda Test Etmə Təlimatı

1. Kompüter və telefon **eyni Wi-Fi şəbəkəsinə** qoşulu olmalıdır.
2. Kompüterdə serveri işə salın (`start_windows.bat` və ya `py -m http.server 8080`).
3. Kompüterin lokal IP ünvanını tapın:
   - Windows: `ipconfig` → **IPv4 Address** (məsələn, `192.168.1.42`).
   - macOS/Linux: `ifconfig` və ya `ip a`.
4. Telefonun brauzerində (Chrome / Safari) ünvanı açın:
   `http://192.168.1.42:8080`
5. Ekranda avtomatik olaraq **virtual joystick**, **toxunaraq kamera idarəsi**, **İSTİFADƏ** və **TULLAN** düymələri görünəcək.

---

## 5. Şəkilləri, Məktubu, Tarixləri və Xatirələri Dəyişmək

1. **Şəkillər**:
   - Öz şəkillərinizi `assets/photos/` qovluğuna qoyun.
   - Eyni fayl adlarından istifadə etsəniz (`couple_portrait.png`, `memory_01.png` ... `memory_10.png`, `strip_01.png`, `strip_02.png`) kod dəyişməyə ehtiyac qalmayacaq.
2. **Mətnlər, tarixlər və məktub**:
   - `config/memories.js` faylını açın.
   - `memories` bölməsində hər şəklin `date`, `title`, `caption` sahələrini yeniləyin.
   - `letter` bölməsində məktubun salamlaşmasını, abzaslarını və imzasını dəyişin.
   - `datePlaques`, `memoryBook`, `finalBoard` və `proposal` mətnlərini istədiyiniz kimi tənzimləyin.
   - Faylı yadda saxlayıb brauzeri yeniləyin (`Ctrl + F5`).

---

## 6. Nurcan 3D Obrazını Redaktə Etmək

Hal-hazırda layihədə ağ nağıl libasında, göz qırpan və emosiyaları olan stilizə olunmuş **Nurcan 3D obrazı** (`js/character.js`) yerləşir və giriş zalındakı real vaxt güzgüsündə tam boyu ilə görünür.

- **Rəngləri sürətli dəyişmək (dəri, saç, göz, dodaq, libas):**
  `config/memories.js` faylındakı `character` obyektində hex rəng kodlarını dəyişin.
- **Referans şəkillər əsasında xüsusi Blender `.glb` modeli ilə əvəz etmək:**
  1. Referans şəkillərə uyğun modeli Blender-də hazırlayıb `.glb` formatında ixrac edin (`assets/models/nurcan.glb`).
  2. `js/character.js` içində `GLTFLoader` əlavə edib həmin modeli yükləyin və `root` qrupuna qoşun.
  3. Mövcud animasiyalar (gəzmək, qaçmaq, tullanmaq, göz qırpma və final reaksiyası) və real vaxt güzgü əksi avtomatik işləyəcək.

---

## 7. İdarəetmə

- **Kompüter**:
  - `W A S D` / Oxlar — hərəkət
  - `Siçan` (kliklə və ya sürüklə) — kamera
  - `Shift` — qaçmaq
  - `Space` — tullanmaq
  - `E` — qarşılıqlı təsir (qapı, şəkil, məktub, kitab, musiqi qutusu, ayıcığ, hədiyyə qutusu)
- **Telefon**:
  - Sol alt virtual joystick — hərəkət
  - Ekranda sürükləmə — kamera
  - Sağ alt `İSTİFADƏ` / `TULLAN` düymələri

Oyun irəliləyişi və son mövqe avtomatik olaraq brauzerin `localStorage` yaddaşında saxlanılır (`DAVAM ET` düyməsi aktiv olur).

---

*Ən gözəl təsadüfüm — Nurcan. ❤️*

## Xatirə kartları
Əsas menyuda "XATİRƏ KARTLARI" düyməsi. 8 cüt, xal, vaxt, cəhd. Şəkil siyahısı: `js/cards.js` (PHOTOS).
