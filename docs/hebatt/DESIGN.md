# Design System — Daily Todo App (React Native)

## 1. Filosofi Visual ("Playful Daily Journal")

Desain dibuat terasa seperti **buku catatan harian pribadi yang hangat dan tenang**, bukan aplikasi produktivitas korporat atau *dashboard* teknologi yang kaku.

- **Warm, Human & Playful:** Menggunakan pastel Peach dan Mint dengan varian light/dark yang tetap berwarna, bukan putih steril atau abu-abu suram.
- **Organic Typography:** Menghindari font bergaya robot, terminal (*monospace*), maupun font bawaan sistem yang kaku (`Roboto`, `SF Pro`, `Inter`, `JetBrains Mono`). Seluruh teks memakai tipografi *humanist* yang lembut dan akrab dibaca setiap hari.
- **Zero Visual Noise:** Tanpa kotak input, tanpa *card* bertumpuk, tanpa *badge* mencolok, dan tanpa teks basa-basi (*microcopy* panduan, kutipan motivasi, atau statistik).
- **Tactile & Calm:** Setiap interaksi (ketik, centang, geser urutan, *swipe* hapus) punya respons halus yang natural di jempol.

### Identitas aplikasi

Ikon Daily Todo memadukan centang mint dan titik peach di atas hijau gelap `#102F2C`. Gunakan [ikon penuh](../../assets/icon.png) untuk ikon aplikasi dan [simbol transparan](../../assets/adaptive-icon.png) untuk lapisan depan ikon adaptif Android serta layar pembuka. Simbol tetap di tengah agar aman saat launcher memotong ikon menjadi lingkaran. Layar pembuka memakai latar yang sama dan `imageWidth` 192 di [app.json](../../app.json).

---

## 2. Tipografi (Daily & Aesthetic — Anti-Robot)

### Font Pairing Utama (Recommended)

| Peran | Font Family | Paket Expo | Karakter & Alasan |
| :--- | :--- | :--- | :--- |
| **Primary UI & Task** | `DM Sans` | `@expo-google-fonts/dm-sans` | *Humanist geometric sans* dengan kurva lembut dan organik. Sangat nyaman dibaca tiap hari, rapi tapi tetap hangat—jauh dari kesan kaku/robot. |
| **Editorial Accent** | `Lora` | `@expo-google-fonts/lora` | *Soft calligraphic serif* bergaya jurnal harian. Dipakai secara hemat hanya untuk aksen tanggal hari ini di bagian atas atau *empty state* yang puitis tipis. |
| **Deadline & Waktu** | `DM Sans` (Medium) | `@expo-google-fonts/dm-sans` | Menggantikan font monospace sepenuhnya. Angka dan label tanggal (`Today, 18:00`, `28 Nov`) tetap menyatu lembut dengan teks tugas. |

### Alternatif Pairing (Opsional, Tinggal Tukar di `tokens.ts`)
- **Lebih Cozy & Membulat:** `Nunito Sans` (UI & Task) + `Newsreader` (Editorial Accent).
- **Lebih Indie & Editorial:** `Karla` (UI & Task) + `Fraunces` (Editorial Accent).

### Type Scale

| Token | Font | Weight | Size | Line Height | Letter Spacing | Penggunaan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `editorialDate` | `Lora` | Medium (`500`) | `22px` | `28px` | `-0.2px` | Tanggal hari ini di top bar (mis. *Fri, 27 Nov*) |
| `inputText` | `DM Sans` | Regular (`400`) | `17px` | `24px` | `-0.1px` | Teks ketikan pada *bottom-border input* |
| `taskTitle` | `DM Sans` | Regular (`400`) | `16px` | `23px` | `-0.1px` | Judul tugas di daftar |
| `taskCompleted` | `DM Sans` | Regular (`400`) | `16px` | `23px` | `-0.1px` | Judul tugas selesai (dengan *strikethrough*) |
| `sheetTitle` | `Lora` | Medium (`500`) | `19px` | `26px` | `-0.2px` | Judul *Bottom Sheet* (Deadline / Edit) |
| `controlLabel` | `DM Sans` | Medium (`500`) | `13px` | `18px` | `0px` | Label kontrol inline (*Urgency*, *No deadline*, header *Completed*) |
| `deadlineMeta` | `DM Sans` | Medium (`500`) | `12px` | `16px` | `0.1px` | Label tenggat waktu di sisi kanan baris |

---

## 3. Palet Warna (Classic & Seasonal Themes)

Preferensi tersimpan di SQLite sebagai gabungan dua dimensi: **Family** — **Classic** (`Peach` / `Mint`, tanpa partikel musiman) atau **Seasons** (`Live Season` otomatis mengikuti siklus 4 musim meteorologis belahan utara: Mar–Mei Spring, Jun–Agu Summer, Sep–Nov Autumn, Des–Feb Winter; serta pilihan manual terkunci `Spring`, `Summer`, `Autumn`, `Winter`) — dan **Appearance** (`System` / `Light` / `Dark`). Setiap keluarga warna memiliki varian light dan dark sendiri di React Native maupun Android Widget (`WidgetThemePalette`). Appearance `System` mengikuti skema warna Android secara reaktif.

| Varian | Canvas | Surface | Primary | Accent | Karakter |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Peach Light** | `#FFF4EC` | `#FFF9F5` | `#392620` | `#C96E59` | Hangat, cerah, dan bersahabat |
| **Peach Dark** | `#2A1F1D` | `#342724` | `#FFF2EA` | `#F1A38C` | Cocoa hangat dengan coral lembut |
| **Mint Light** | `#EFF9F3` | `#F8FCFA` | `#20352A` | `#4D8B68` | Segar dan tenang |
| **Mint Dark** | `#18251F` | `#203129` | `#EFFBF3` | `#81C59A` | Forest gelap yang lembut, bukan hitam suram |
| **Spring Light / Dark** | `#FDF5F7` / `#231920` | `#FFFBFD` / `#2D2029` | `#342129` / `#FDEFF4` | `#C85F82` / `#F097B5` | Kelopak sakura & yozakura malam bercahaya |
| **Summer Light / Dark** | `#F2F8FB` / `#14222B` | `#FAFDFF` / `#1B2D38` | `#1B303D` / `#EAF6FC` | `#2B7A9B` / `#6EC3E6` | Langit pesisir hangat & kunang-kunang senja |
| **Autumn Light / Dark** | `#FBF3E8` / `#251B14` | `#FFFAF2` / `#30231A` | `#382417` / `#FBF0E2` | `#B85A28` / `#E88D55` | Daun maple & ginkgo di atas perkamen hangat |
| **Winter Light / Dark** | `#F3F6FA` / `#141B26` | `#FBFCFF` / `#1B2433` | `#1E2938` / `#EDF3FC` | `#4673A3` / `#85B4E8` | Salju alpine & frost aurora bercahaya |

Saat tema bermusim aktif (`season !== null`), seluruh aplikasi (layar utama, drawer arsip, kalender, serta widget) menampilkan lingkungan musiman berbasis UI thread Reanimated (`SeasonalEnvironment.tsx` — seluruh partikel menggunakan `<View>` murni tanpa `<Svg>` per-partikel, hanya menjalankan maksimal satu `SeasonalAtmosphere` aktif pada satu layar, *self-unmounting* untuk `SeasonalBurst` dan `SeasonalTearCascade` sehingga 0 view/worklet saat diam, serta mematuhi `useReducedMotion`): atmosfer partikel halus (salju jatuh, kelopak sakura, daun maple, sun-motes / kunang-kunang), crest musiman di header, dekorasi salju/kelopak pada binder spine, **topper pin organik pseudo-acak deterministik** (`getPinTopperVariant` + `SeasonalPinTopper` di app & `CalendarCellPainter.drawPinTopper` di widget: ~70% pin mendapat variasi organik seperti gundukan salju menumpuk/miring/tetesan es di Winter, kelopak sakura di Spring, daun gugur di Autumn, atau tetesan embun/kunang-kunang di Summer sementara ~30% dibiarkan bersih agar natural), ilustrasi bunga botani musiman (termasuk bunga bersalju di Winter & radial glow di Dark mode), efek percikan radial saat mencentang todo, serta hujan partikel dari garis perforasi saat menyobek bulan kalender.

Nilai lengkap seluruh semantic token berada di `src/theme/tokens.ts`. Semua foreground teks memenuhi kontras yang sesuai perannya; warna urgency tetap amber/coral dan status selesai memakai sage.

---

## 4. Layout, Spacing & Grid

Menggunakan skala dasar **4px** dengan ruang napas (*whitespace*) yang lega agar antarmuka terasa ringan.

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `space.xs` | `4px` | Jarak mikro antar titik warna & teks |
| `space.sm` | `8px` | Jarak antar kontrol inline (*Urgency* & *Deadline*) |
| `space.md` | `12px` | Jarak ikon *checkbox* ke teks tugas |
| `space.lg` | `16px` | Padding vertikal baris tugas (`14px`–`16px`) |
| `space.xl` | `24px` | Padding horizontal utama layar (*left/right margin*) |
| `space.2xl` | `32px` | Jarak pemisah antara area Input dengan Daftar Tugas |
| `touchTargetMin` | `44px` | Area sentuh minimum untuk tombol jempol (*checkbox*, *grip*, *toggle*) |

### Border Radius

| Token | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `radius.pill` | `999px` | *Checkbox* bulat penuh, pil kontrol *Deadline/Urgency*, *Undo Toast* |
| `radius.md` | `12px` | Baris tugas saat sedang terangkat (*dragging state*), preset tombol |
| `radius.sheet` | `24px` | Sudut atas *Bottom Sheet* (`borderTopLeftRadius`, `borderTopRightRadius`) |

---

## 5. Spesifikasi Komponen Inti

### 5.1 Top Bar (Ultra Minimal)
- **Tinggi:** `48px` di bawah *Safe Area Top*.
- **Kiri:** Tombol icon-only arsip selesai lalu tanggal hari ini dalam `Lora` Medium `22px`. Tidak ada logo besar atau tulisan "My Tasks".
- Ikon kalender membuka lembar sobek dari Home. Tombol kembali di kiri atas mengembalikan daftar dan draf sebelumnya.
- Ikon lonceng membuka **Reminders**. Pilihan `10m` dan `Due` terpisah agar pengguna dapat memilih satu atau kedua waktu. Tombol **Test urgent popup** langsung menampilkan simulasi 10 menit sebelum tenggat.
- Ikon palet membuka pilihan Peach/Mint dan System/Light/Dark. Pertahankan `strokeWidth: 1.75` dan target sentuh `44×44px`.

### 5.2 Signature Bottom-Border Input (`BottomBorderInput`)
- **Container Input:** Tanpa *background*, tanpa *border* kiri/kanan/atas, tanpa *border-radius*.
- **Garis Bawah:** `borderBottomWidth: 1.5`, warna `inputBorderIdle` -> bertransisi halus (`180ms`) ke `inputBorderFocus` saat fokus.
- **Padding Vertikal Input:** `paddingVertical: 12px`.
- **Placeholder:** `"What needs to be done?"` warna `textMuted`.
- **Inline Optional Toolbar (Tepat di bawah garis bawah, `marginTop: 10px`):**
  - Tinggi `32px`, `flexDirection: 'row'`, `alignItems: 'center'`, `gap: 12px`.
  - **Urgency Selector:** Pil lembut dengan titik warna (`8px`) + label pendek (`Normal` / `High` / `Urgent`). Saat `Normal`, tampil paling samar (`textSecondary`).
  - **Deadline Trigger:** Ikon kalender halus (`14px`) + teks `Unscheduled` (atau label tanggal terpilih, mis. `Today, 18:00`). Jika tenggat pada draf keburu terlewati sebelum disubmit, label berubah menjadi `${formatted} · passed` dalam warna `urgencyUrgent`, tombol `Add` dinonaktifkan, dan menekan `Done` membuka `DeadlineSheet` agar pengguna bisa memilih waktu yang masih di depan.

### 5.3 Todo Row (`TodoRow`)
- **Container:** Tanpa *card* kotak. Padding vertikal `15px`, *hairline divider* bawah `1px` (`borderHairline`, *StyleSheet.hairlineWidth*).
- **Anatomi Kiri -> Kanan:**
  1. **Drag Handle (`⋮⋮`):** Ikon 6-titik (`GripVertical`, `15px`), warna `textMuted`, `opacity: 0.45`. Dipicu lewat *press-in / short long-press* pada handle.
  2. **Checkbox:** Lingkaran `20×20px`, `borderWidth: 1.5`, warna `inputBorderIdle` (idle). Saat dicentang, terisi penuh warna `checkboxDone` (*Muted Sage*) dengan ikon centang tipis putih (`strokeWidth: 2.2`).
  3. **Task Title:** `DM Sans` Regular `16px`, `flex: 1`, mendukung *multi-line* hingga 3 baris rapi.
  4. **Urgency Indicator:** Jika `high` atau `urgent`, tampilkan **titik organik `7×7px`** di sebelah kanan teks (atau sebelum label deadline). Tidak pernah menggunakan *badge* teks kotak warna-warni.
  5. **Optional Deadline:** Rata kanan, `DM Sans` Medium `12px`, warna `textSecondary` (berubah ke `urgencyUrgent` jika *overdue*).
- **Dragging State (Saat Digeser):**
  - Latar berubah ke `bgSurface`, `borderRadius: 12px`, `scale: 1.02`, bayangan lembut (`shadowOpacity: 0.12`, `shadowRadius: 12`, `elevation: 6`), garis bawah sementara disembunyikan.
- **Swipe-to-Delete:**
  - Geser ke kiri menampakkan latar `urgencyUrgent` dengan ikon tempat sampah (`Trash2`, `18px`, putih) rata kanan.

### 5.4 Completed Log Drawer (`CompletedDrawer`)
- Kanvas utama hanya merender todo aktif. Todo selesai dipindahkan ke drawer kiri selebar maksimal `390px`.
- Drawer dapat dibuka dari tombol icon-only di top bar dan ditutup dengan tombol X/Android Back.
- Isi drawer bersifat **log/arsip**: judul strikethrough, tanggal selesai, tanpa checkbox interaktif, tanpa restore/undo, tanpa edit, dan tanpa drag.
- Satu-satunya aksi item adalah hapus permanen melalui ikon Trash dengan dialog konfirmasi native.
- Drawer memakai surface tema aktif, overlay lembut, dan selalu menutup keyboard sebelum dibuka.

### 5.5 Bottom Sheet (`DeadlineSheet` & `EditTodoSheet`)
- **Surface:** `bgSurface` dengan `radius.sheet` (`24px`), *handle bar* tipis di atas (`36×4px`, warna `borderHairline`).
- **Backdrop:** Dimmed lembut `rgba(22, 21, 19, 0.42)`.
- **Preset Cepat Deadline & Validasi Masa Depan:** Baris tombol lembut berlatar `bgSubtle` (`Today`, `Tomorrow`, `Pick Date & Time`, dan tombol teks `Clear` warna `urgencyUrgent` jika sudah ada deadline). Pembuatan to-do baru maupun pemilihan tenggat baru selalu mewajibkan waktu yang masih di depan (`dueAt > now`): `Pick Date & Time` otomatis memulai dari slot mendatang yang dibulatkan (`createDefaultCustomDeadline`), dan memilih waktu yang sudah lewat menampilkan pesan tenang `"Choose a time still ahead."` tanpa menutup sheet. Pada tugas lama yang sudah overdue, pengeditan judul/urgency tetap diizinkan selama tenggat tidak diganti ke waktu lampau baru.

### 5.6 Undo Toast (`UndoToast`)
- Muncul melayang di bawah (`bottom: SafeAreaBottom + 20px`), bentuk pil penuh (`radius.pill`), latar `toastBg`, padding `12px 18px`.
- Isi ringkas: `"Entry removed."` di kiri + tombol teks tebal `"Restore"` di kanan. Hilang otomatis dalam `3000ms`.

---

## 6. Motion & Haptic Feedback

Semua animasi dijalankan di *UI Thread* menggunakan `react-native-reanimated`. Getaran (*haptics*) dijaga seminimal mungkin agar tidak menimbulkan kesan lag saat transisi berlangsung.

| Interaksi | Animasi | Haptic (`expo-haptics`) |
| :--- | :--- | :--- |
| Fokus ke Input | Transisi warna garis bawah (`180ms`, *ease-out*) | Tidak ada |
| Tambah Tugas / Cycle Urgency / Buka Drawer / Tema & Pengingat | Transisi UI thread (`180–220ms`) | Tidak ada |
| Navigasi & Sobek Kalender / Simpan Sticky Note | 2-slot peel spring & directional grid glide (`180ms`) | Tidak ada |
| Centang Selesai (`TodoRow`) | Skala *checkbox* (`0.85 -> 1.0`) + pindah ke *Accomplished* (`180–220ms`) | `ImpactFeedbackStyle.Light` (hanya saat selesai; sunyi saat restore) |
| Mulai *Drag Reorder* | `scale: 1.02` + bayangan lembut | `ImpactFeedbackStyle.Light` (tanpa getaran saat lepas) |
| *Swipe* Hapus | Baris menyusut halus (`LinearTransition`, `200ms`) + *Undo Toast* naik | `ImpactFeedbackStyle.Light` |

---

## 7. Referensi Token Kode (`src/theme/tokens.ts`)

`src/theme/tokens.ts` adalah source of truth untuk tipografi, spacing, radii, tiga palet konkret, daftar pilihan tema, dan resolver `System`. Jangan menduplikasi hex di komponen.

---

## 8. Aturan Ketat UI (Do & Don't)

- **DO** biarkan *whitespace* lega—kosong itu tenang, bukan rusak.
- **DO** gunakan ikon tipis yang konsisten (`lucide-react-native`, `strokeWidth: 1.75`).
- **DON'T** gunakan font monospace (`JetBrains Mono`, `Courier`), font sistem (`Roboto`, `SF Pro`), atau font tech-geometric kaku (`Space Grotesk`, `Inter`).
- **DON'T** bungkus `TextInput` atau baris tugas dengan kotak *card* berbayangan.
- **DON'T** tambahkan teks penjelas/basa-basi seperti *"Data tersimpan lokal di perangkat"*, *"Tahan untuk menggeser"*, atau *"Semua tugas selesai! Kerja bagus!"*.

## 9. UX & Visual Polish — Editorial Daily Journal

- **Dynamic placeholder:** contoh todo mengikuti empat slot waktu lokal (05–10, 11–14, 15–18, 19–04). Di app, contoh berganti saat mount, kembali foreground, atau submit berhasil. Di widget, contoh dipilih saat render. Warna tetap `textMuted`.
- **Editorial empty state:** bila tugas aktif kosong dan ada penyelesaian hari ini, headline Lora Italic memberi apresiasi tenang dengan jumlah nyata. Bila belum ada penyelesaian, copy mengikuti waktu dan tidak mengklaim pencapaian. Aksen hairline kecil menjaga ruang kosong terasa disengaja.
- **Completed:** header memuat jumlah selesai hari ini dan total; item dikelompokkan menurut hari lokal dengan label Today, Yesterday, atau tanggal ringkas. Tiap baris hanya menampilkan judul tercoret, checkbox untuk restore, dan swipe untuk hapus dengan Undo 3 detik. Clear all memakai satu dialog konfirmasi. Empty state memakai Lora Italic.

## 10. Voice & Tone — Refined Royalty Aesthetic

Seluruh copy UI memakai **bahasa Inggris** dengan diksi tenang, terukur, dan sedikit literer. Pilih kata seperti *perhaps*, *attend to*, *concluded*, *repose*, *settled*, *serene*, *morrow*, *restore*, dan *unscheduled* hanya ketika maknanya membantu. Hindari bahasa fantasi kuno seperti *thou*, *thy*, *milord*, *hark*, dan *quest*. Label aksi tetap singkat dan jelas.

### Dynamic placeholder

Contoh tugas tersedia pada empat pool waktu lokal: morning (05:00–10:59), midday (11:00–14:59), afternoon (15:00–18:59), dan evening/night (19:00–04:59). App memilih contoh saat mount, kembali foreground, dan sesudah submit sukses; pemilihan berikutnya menghindari contoh sebelumnya. Widget memilih contoh saat render. Placeholder memakai `textMuted`; widget dapat membungkusnya hingga dua baris.

### Editorial empty state

Saat daftar aktif kosong, app dan widget menampilkan headline Lora Italic dan subline DM Sans yang terpusat. Tanpa penyelesaian hari ini, copy menyesuaikan jam tanpa mengklaim pencapaian. Jika ada penyelesaian hari ini, copy beralih ke apresiasi halus dengan jumlah nyata: `1 matter concluded today. Do rest at ease.` atau `${count} matters concluded today. Perhaps take your repose.` App memakai hairline kecil sebagai aksen, widget menjaga ruang kosong di bawah input tetap seimbang.

### Accomplished archive

Judul drawer adalah `Accomplished`, dengan ringkasan `${today} concluded today · ${total} in archive`. Riwayat dikelompokkan per tanggal lokal (`Today`, `Yesterday`, lalu `28 Nov`), tanpa tanggal berulang pada baris. Checkbox hijau mengembalikan entri ke daftar aktif dan menampilkan `Returned to your list.`; swipe menghapus entri dengan toast `Entry removed.` dan aksi `Restore` selama tiga detik. `Clear archive` memakai konfirmasi satu langkah. Saat kosong, drawer menampilkan `Nothing concluded as yet.`

Bagian 5.2 dan 5.4 di atas menjelaskan rancangan awal; ketentuan copy dan interaksi terbaru berada di bagian ini.


### Larvis task Undo integration

The partner's visible task lists and widgets refresh from committed SQLite after native reversible operations, even when there is no pending widget queue. Existing Daily Todo visual design is retained; confirmation and the five-second Undo surface are hosted by Larvis. Changed task state refuses Undo rather than replacing subsequent user edits. Device interaction QA is pending.

### Android Home Widget Tap Zones & Unified Quick Popup

- **Strict Tap Zone Separation (`widget_daily_todo.xml` & `widget_todo_row.xml`):**
  - **Quick-input bar (`widget_input_row`):** Membuka `WidgetQuickCaptureActivity` dalam **Create Mode** langsung di atas Home Screen.
  - **Row checkbox (`widget_row_check_target`):** Menyelesaikan tugas langsung di tempat via broadcast dan menyegarkan widget tanpa membuka popup edit maupun aplikasi utama.
  - **Row body / title (`widget_row_body`):** Membuka `WidgetQuickCaptureActivity` dalam **Edit Mode** dengan parameter `mode="edit"` dan `todoId`.
  - **Empty space (`widget_root`, `widget_date`, `widget_empty_state`, `widget_more_text`, dan `<FrameLayout>` `widget_empty_bottom_spacer` fleksibel):** Seluruh area kosong termasuk ruang di bawah baris todo terakhir membuka `MainActivity`.
- **Unified Quick Popup (`WidgetQuickCaptureActivity`):**
  - Memakai scrim `#58161513`, surface tema aktif (`Peach`/`Mint` × `System`/`Light`/`Dark`), tipografi `DM Sans`, dan input *bottom-border* `1.5dp` tanpa kotak dengan baris kontrol inline `Urgency` & `Deadline` (serta strip preset tanggal) di bawah garis input, tanpa haptic `CLOCK_TICK` pada toggle kontrol/preset.
  - **Create Mode:** Input kosong dengan *time-aware placeholder*, tombol aksi kanan `Add`, default `Normal` & `Unscheduled`. Pemilih tanggal/jam otomatis dimulai dari slot waktu mendatang (`WidgetDateFormatter.createDefaultCustomDeadline`) dan menolak tenggat yang sudah lewat (`Choose a time still ahead.`), diselaraskan dengan `WidgetStorage`, `ReversibleTodoEngine`, dan `LarvisBridgeProvider`.
  - **Edit Mode:** Auto-focus dengan judul existing dan kursor di akhir teks, `Urgency` & `Deadline` terisi nilai terbaru dari SQLite (+ antrean widget), tombol `Add` disembunyikan, serta baris aksi bawah terpisah kiri-kanan: ikon `Trash2` + **`Remove`** berwarna `urgencyUrgent` dengan konfirmasi inline 1-langkah (`Remove` -> `Confirm?`) di sisi kiri, dan pil **`Save`** di sisi kanan. Save atau Remove menyegarkan widget seketika dan kembali ke Home Screen; tap scrim atau tombol Back menutup tanpa menyimpan.


## Kalender sobek dan widget Daily Todo · Calendar

Kepala kalender (`CalendarHeaderCard`) mengikuti warna Peach atau Mint dari tema aktif dengan gradasi `bgSubtle` ke `accentSoft`. Label `MMM YYYY` berada di kiri atas bersama pil `Today` di kanan atas saat melihat tanggal selain hari ini, sedangkan hari ini menampilkan ilustrasi bunga botani sesuai tema (`ThemeFlower`: peach blossom di Peach Light, ember lotus bercahaya dengan halo radial di Peach Dark, meadow daisy di Mint Light, dan bioluminescent moonflower dengan halo radial di Mint Dark) di samping angka tanggal editorial `Lora`. Subjudul memakai bahasa tenang yang komunikatif (`Today · clear so far`, `... · open page`, atau `... · N notes waiting`), sedangkan baris aksi bawah memakai `Lora Italic` (`Leave a note for today`, `Tend to today's notes`, `Look back on ...`, atau `A quiet page — nothing was pinned on ...` untuk hari lampau kosong; tombol `+` disembunyikan pada hari lampau). Tepat di bawah kartu kepala terdapat **binder spine** statis (`[ < ]   o   o   [ > ]`) dengan tombol melingkar navigasi bulan di ujung kiri-kanan dan dua rivet jilid 3D di tengah, menyatu rata ke atas tumpukan kertas.

Tumpukan kertas (`TearOffMonthSheet`) memakai `bgSurface` di atas `bgCanvas` dengan dua lapisan tepi kertas dekoratif di bagian bawah (`-4px` dan `-8px`) serta perforasi titik mikro SVG di tepi atas. Lembar aktif dan lembar bulan berikutnya berjalan pada **persistent 2-slot deck** (`Slot 0` & `Slot 1` sama-sama `StyleSheet.absoluteFill` 1:1 tanpa offset, dengan 42 sel `CalendarDayCell` dimemoize dan memakai `key` slot tetap `0..41` sehingga perpindahan bulan melakukan update prop in-place tanpa unmount/remount native View). Lapisan bayangan tipis berbasis GPU `opacity` pada lembar belakang memudar halus seiring tarikan tanpa menganimasikan `elevation` Android ataupun `needsOffscreenAlphaCompositing` permanen pada lembar. Tarikan ke bawah atau diagonal memakai proyeksi momentum (`velocity` + `distance`), rotasi peel natural hingga `±14°`, animasi jatuh `withTiming` berbasis kecepatan (`110–200ms`, tanpa ekor asimtotik) yang langsung memicu `SeasonalTearCascade` saat dilepas, batal otomatis saat di-flick kembali ke atas, dan tanpa getaran haptic.

Teks `SHEET XX/12` dan baris inisial bulan `J F M A M J J A S O N D` tidak lagi digunakan. Mengetuk nama **Bulan** atau **Tahun** pada tajuk kertas membuka `CalendarMonthYearPicker` (grid 2×6 nama bulan lengkap dan grid 3×4 daftar tahun dengan navigasi rentang `<` / `>`) untuk berpindah dalam satu ketukan. Perpindahan bulan non-sobek (`<`, `>`, `Today`, picker) mempertahankan permukaan kertas tetap diam dan hanya menggeser grid tanggal secara arah (`180ms`, `EASE_OUT`), menghormati `useReducedMotion`.

Pada grid enam baris Minggu–Sabtu (`CalendarDayCell`), sel tanpa tugas memusatkan angka dua digit dengan lingkaran penuh `accent` pada hari ini dan cincin `accent` pada tanggal terpilih; angka tanggal lampau dilunakkan dengan `textSecondary`. Sel yang memiliki catatan menempatkan angka ringkas di pojok kiri atas sehingga sticky note kotak miring ber-pushpin merah (+ lencana `+N` untuk beberapa tugas) tampil lega. Mengetuk tanggal lampau yang kosong hanya memilih tanggal tersebut tanpa membuka modal kosong; tanggal lampau yang memiliki riwayat tugas tetap dapat dibuka untuk ditinjau, dicentang/dipulihkan, atau dihapus tanpa tombol `Pin a task`.

Overlay hari (`DayStickyNoteOverlay`) dan pemilih bulan/tahun (`CalendarMonthYearPicker`) memosisikan diri secara terpusat di atas area lembar kalender (tepat di bawah binder spine lewat *top spacer* `flexShrink: 1` yang otomatis mengalah saat keyboard Android muncul) sementara isi lembar kalender di belakangnya memudar menjadi **frosted Gaussian blur** (`filter: blur(6.5)` + `opacity: 0.42`, `185ms` C++ Reanimated CSS transition yang kembali ke `RenderEffect = null` saat diam dan menghormati `useReducedMotion`). Seluruh permukaan kalender memakai `boxShadow` berbasis kanvas dan `needsOffscreenAlphaCompositing` tanpa `elevation` Android, serta transisi buka/tutup terkontrol pada UI thread (`195ms` masuk / `160ms` keluar, `scale 0.965 <-> 1`, `translateY 8 <-> 0`) agar tidak menyisakan bayangan abu-abu (*ghost shadow*) maupun patah saat ditutup. Di dalam `DayStickyNoteOverlay`, tampil **floating date pill** di atas, **stage card** berangka tanggal editorial di kiri atas + area catatan (dropzone putus-putus `Pin a task` saat kosong, daftar catatan bertumpuk, atau editor sticky note miring ber-pushpin 3D tanpa garis bawah form, dilengkapi chip jam & urgency), serta **floating pill bar** di bawah (`Close` + `Pin a task`, atau 4 swatch warna ber-ring + `Trash` + `X` + `✓ Save`). Pembuatan catatan baru di hari ini menolak jam yang sudah lewat (`Choose a time still ahead.`), dan penyimpanan catatan berlangsung sunyi tanpa getaran.

Widget kalender 4×4 (`TearOffCalendarWidgetProvider`) menampilkan 42 sel, seluruh tugas terjadwal (aktif maupun selesai via `SqliteBootstrapReader.readCalendarSnapshot` + `WidgetStorage.applyCalendarPendingOverlay`, sementara widget daftar tetap aktif-saja), dan ilustrasi bunga per-tema (`calendar_flower_peach_light`, `calendar_flower_peach_dark`, `calendar_flower_mint_light`, `calendar_flower_mint_dark` — varian dark memakai radial glow halo `aapt:attr`) dengan palet `WidgetThemePalette`. Ringkasan banner menampilkan `Clear` atau `N open` untuk tugas belum selesai. Baik `CalendarCellPainter` pada widget maupun `CalendarDayCell` di dalam aplikasi memakai bahasa visual 3 status yang sama: **terlewat & belum selesai** (prioritas tertinggi — bingkai koral + lencana `!` koral), **aktif mendatang** (pin koral standar), dan **selesai** (pin hijau sage + ikon centang `✓` di dalam catatan, opacity lebih lembut). Panah serta `Today` mengubah bulan pada widget itu saja; header membuka bulan yang ditampilkan di aplikasi (`monthOnly=true`), sedangkan mengetuk tanggal mana pun membuka popup native translucent **`CalendarDayPopupActivity`** (menyerupai `DayStickyNoteOverlay`: pil tanggal `Lora Medium`, daftar catatan di dalam `MaxHeightScrollView` adaptif tanpa nested `ScrollView` + *vertical fading edge* dan editor multiline yang dapat digulir, tipografi percakapan `Lora Italic` + `DM Sans` seperti `"This page has turned."` / `"Pin a little note"`, mengurutkan `running late` → aktif → `all done`, kartu selesai memakai centang hijau penuh + coretan dengan toggle dua arah `PendingWidgetAction.Uncomplete` / `uncompleteTodo`, serta sticky note editor miring ber-pushpin tanpa membuka `MainActivity`). Tombol `+` pada banner membuka popup yang sama langsung dalam mode compose untuk hari ini. Perubahan `noteColor` ikut disinkronkan antara widget dan SQLite/JS. Widget daftar tetap mempertahankan quick popup dan checkbox sendiri.
