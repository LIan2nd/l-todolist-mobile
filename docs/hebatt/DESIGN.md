# Design System — Daily Todo App (React Native)

## 1. Filosofi Visual ("Playful Daily Journal")

Desain dibuat terasa seperti **buku catatan harian pribadi yang hangat dan tenang**, bukan aplikasi produktivitas korporat atau *dashboard* teknologi yang kaku.

- **Warm, Human & Playful:** Menggunakan pastel Peach dan Mint dengan varian light/dark yang tetap berwarna, bukan putih steril atau abu-abu suram.
- **Organic Typography:** Menghindari font bergaya robot, terminal (*monospace*), maupun font bawaan sistem yang kaku (`Roboto`, `SF Pro`, `Inter`, `JetBrains Mono`). Seluruh teks memakai tipografi *humanist* yang lembut dan akrab dibaca setiap hari.
- **Zero Visual Noise:** Tanpa kotak input, tanpa *card* bertumpuk, tanpa *badge* mencolok, dan tanpa teks basa-basi (*microcopy* panduan, kutipan motivasi, atau statistik).
- **Tactile & Calm:** Setiap interaksi (ketik, centang, geser urutan, *swipe* hapus) punya respons halus yang natural di jempol.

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

## 3. Palet Warna (Pastel Themes)

Preferensi tersimpan di SQLite sebagai gabungan dua dimensi: **Color** (`Peach` / `Mint`) dan **Appearance** (`System` / `Light` / `Dark`). Setiap keluarga warna memiliki varian light dan dark sendiri. Appearance `System` mengikuti skema warna Android secara reaktif tanpa mengganti keluarga warna yang dipilih.

| Varian | Canvas | Surface | Primary | Accent | Karakter |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Peach Light** | `#FFF4EC` | `#FFF9F5` | `#392620` | `#C96E59` | Hangat, cerah, dan bersahabat |
| **Peach Dark** | `#2A1F1D` | `#342724` | `#FFF2EA` | `#F1A38C` | Cocoa hangat dengan coral lembut |
| **Mint Light** | `#EFF9F3` | `#F8FCFA` | `#20352A` | `#4D8B68` | Segar dan tenang |
| **Mint Dark** | `#18251F` | `#203129` | `#EFFBF3` | `#81C59A` | Forest gelap yang lembut, bukan hitam suram |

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
- **Kanan:** Tombol icon-only Palette untuk memilih keluarga warna Peach/Mint dan appearance System/Light/Dark; `strokeWidth: 1.75`, tap target `44×44px`.

### 5.2 Signature Bottom-Border Input (`BottomBorderInput`)
- **Container Input:** Tanpa *background*, tanpa *border* kiri/kanan/atas, tanpa *border-radius*.
- **Garis Bawah:** `borderBottomWidth: 1.5`, warna `inputBorderIdle` -> bertransisi halus (`180ms`) ke `inputBorderFocus` saat fokus.
- **Padding Vertikal Input:** `paddingVertical: 12px`.
- **Placeholder:** `"What needs to be done?"` warna `textMuted`.
- **Inline Optional Toolbar (Tepat di bawah garis bawah, `marginTop: 10px`):**
  - Tinggi `32px`, `flexDirection: 'row'`, `alignItems: 'center'`, `gap: 12px`.
  - **Urgency Selector:** 3 titik mini atau pil lembut dengan titik warna (`8px`) + label pendek (`Normal` / `High` / `Urgent`). Saat `Normal`, tampil paling samar (`textSecondary`).
  - **Deadline Trigger:** Ikon kalender halus (`14px`) + teks `No deadline` (atau label tanggal terpilih, mis. `Today, 18:00`). Tidak berbentuk tombol tebal—hanya teks + *hitSlop* luas, atau pil latar `bgSubtle` saat sudah terisi.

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
- **Preset Cepat Deadline:** Baris tombol lembut berlatar `bgSubtle` (`Today`, `Tomorrow`, `Pick Date & Time`, dan tombol teks `Clear` warna `urgencyUrgent` jika sudah ada deadline).

### 5.6 Undo Toast (`UndoToast`)
- Muncul melayang di bawah (`bottom: SafeAreaBottom + 20px`), bentuk pil penuh (`radius.pill`), latar `toastBg`, padding `12px 18px`.
- Isi ringkas: `"Task deleted"` di kiri + tombol teks tebal `"Undo"` di kanan. Hilang otomatis dalam `3000ms`.

---

## 6. Motion & Haptic Feedback

Semua animasi dijalankan di *UI Thread* menggunakan `react-native-reanimated`.

| Interaksi | Animasi | Haptic (`expo-haptics`) |
| :--- | :--- | :--- |
| Fokus ke Input | Transisi warna garis bawah (`180ms`, *ease-out*) | Tidak ada |
| Tambah Tugas Baru | Baris baru masuk halus (*fade + slideY `-8 -> 0`*, `220ms`) | `ImpactFeedbackStyle.Light` |
| Centang Selesai | Skala *checkbox* (`0.85 -> 1.05 -> 1.0`) + pudar & geser ke *Completed* (`240ms`) | `NotificationFeedbackType.Success` |
| Mulai *Drag Reorder* | `scale: 1.02` + *spring* (`damping: 20, stiffness: 260`) | `ImpactFeedbackStyle.Medium` |
| Lepas *Drag Reorder* | Kembali ke `scale: 1.0` (*spring*) | `ImpactFeedbackStyle.Light` |
| *Swipe* Hapus | Baris menyusut tinggi ke `0` (`200ms`) + *Undo Toast* naik | `ImpactFeedbackStyle.Light` |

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
