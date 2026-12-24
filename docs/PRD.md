# PRD & Arsitektur Teknis — Daily Todo App (React Native)

## Bagian 1: Product Requirements Document (PRD)

### 1.1 Visi & Latar Belakang
Aplikasi *todo list* harian yang ekstrem sederhana, cepat, dan personal. Banyak aplikasi *task manager* gagal dipakai konsisten karena terlalu banyak friksi—menu folder, kalender kompleks, *onboarding*, dan statistik yang justru memperlambat niat mencatat tugas kecil sebelum terlupa.

**Prinsip Produk:**
- **Zero Clutter:** Satu layar utama saja. Tidak ada *bottom tab bar*, *sidebar*, banner motivasi, *progress ring*, atau teks basa-basi penjelas fitur.
- **Instant Capture:** Buka aplikasi -> kursor langsung aktif di input *bottom-border* -> ketik -> tekan `Done/Enter` -> tugas langsung muncul di daftar.
- **Zero-Friction Metadata:** *Urgency* dan *Deadline* bersifat **100% opsional**. Pengguna harus tetap bisa menambah tugas hanya dengan mengetik judulnya.
- **Thumb-First & Sub-16ms Feel:** Semua interaksi (ketik, centang, *drag* urutan, *swipe* hapus) dirancang nyaman untuk satu tangan dan terasa instan tanpa *loading spinner*.

---

### 1.2 Scope Produk (v1.0 MVP vs Non-Goals)

| In-Scope (Aktif) | Out-of-Scope / Non-Goals |
| :--- | :--- |
| Input cepat model *bottom-border* tanpa kotak (*auto-focus*). | Akun pengguna, login, dan *cloud sync*. |
| Daftar tugas aktif langsung di bawah input. | Folder, proyek, *nested sub-tasks*, atau sistem tag rumit. |
| Pengaturan urutan manual (*drag-and-drop* dengan *haptic* halus). | Statistik produktivitas, *streak*, atau gamifikasi. |
| *Urgency* opsional 3 tingkat (`normal`, `high`, `urgent`). | Kanban board atau papan proyek kolaboratif. |
| *Deadline* opsional khusus waktu mendatang (preset + picker). | Kolaborasi tim atau *sharing* daftar. |
| Drawer arsip **Accomplished** (kelompok tanggal, restore, swipe hapus + Undo). | *Recurring tasks* otomatis (kandidat v1.1). |
| Edit tugas & *swipe-to-delete* dengan *Undo toast* 3 detik. | Notifikasi *push* dari server. |
| Pengingat lokal Android (`1d`, `3h`, `1h`, `10m`, `Due`) + popup mendesak. | |
| Kalender sobek bulanan (`TearOffCalendarMode`) & catatan tempel per hari. | |
| Widget Home Screen Android (daftar quick-capture + kalender 4×4) & bridge Larvis. | |
| Keluarga tema Peach/Mint; masing-masing mendukung System/Light/Dark. | |

---

### 1.3 Spesifikasi Fitur & Alur Pengguna

#### F1. Signature Bottom-Border Input (Capture Instan)
- **Tampilan:** `TextInput` transparan lebar penuh dengan hanya garis bawah (`borderBottomWidth: 1.5`) tanpa kotak atau *background fill*. Garis bawah sedikit lebih terang saat fokus.
- **Perilaku:**
  - *Placeholder* tunggal: `"What needs to be done?"`.
  - Tekan tombol `Done` / `Return` di keyboard HP -> tugas langsung masuk ke **urutan paling atas** daftar aktif (agar langsung terlihat tanpa *scroll*), input otomatis kosong, dan *urgency/deadline* kembali ke nilai *default* (`normal` / `null`).
  - Jika input kosong/spasi saja, tombol submit diabaikan secara halus tanpa pesan error berisik.

#### F2. Optional Urgency Selector
- **Lokasi:** Baris kontrol tipis tepat di bawah garis *bottom-border* input.
- **3 Level:**
  - `normal` (*default*): Titik abu-abu redup — pada baris list tidak menampilkan indikator mencolok.
  - `high`: Titik/aksen tipis amber (`#F59E0B`).
  - `urgent`: Titik/aksen tipis coral merah (`#EF4444`).
- **Interaksi:** Ketuk berulang (*cycle tap*) atau pilih 3 titik mini secara langsung tanpa membuka modal.

#### F3. Optional Deadline Picker & Guardrail Masa Depan
- **Lokasi:** Pil mini (`Unscheduled`) di sebelah pemilih *urgency*.
- **Interaksi:** Mengetuk pil membuka *Bottom Sheet* native-style dengan opsi cepat:
  - **Today** (default `23:59` lokal; disembunyikan jika jam sudah melewati `23:59`).
  - **Tomorrow** (`23:59` esok hari).
  - **Pick Date & Time** (*native picker* yang otomatis memulai pada slot mendatang yang dibulatkan via `createDefaultCustomDeadline`, bukan waktu yang keburu lewat).
  - **Clear** (mengembalikan ke `null`).
- **Aturan Tenggat Masa Depan (Semua Jalur):** Pembuatan to-do baru dengan tenggat yang sudah lewat (`dueAt <= now`) dilarang di seluruh permukaan—input utama, `DeadlineSheet`, kalender sobek (`DayStickyNoteOverlay` & tanggal lampau), popup widget cepat (`WidgetQuickCaptureActivity`), penyimpanan/antrean widget (`WidgetStorage` / `todoRepository`), serta bridge Larvis (`LarvisBridgeProvider` / `ReversibleTodoEngine`). Pada tugas lama yang sudah overdue, pengeditan judul/urgency tetap diizinkan selama tenggat tidak diubah ke waktu lampau baru.
- **Visual di List:** Ditampilkan rata kanan dengan `DM Sans Medium`, misal `Today, 18:00` atau `28 Nov`. Jika waktu sekarang melewati *deadline* (`now > dueAt`), warna label berubah menjadi coral redup.

#### F4. Manual Reordering (Drag & Drop)
- **Trigger:** Ikon grip 6-titik (`⋮⋮`) di sisi paling kiri tiap baris (selalu terlihat samar pada *opacity* `0.45` karena perangkat sentuh tidak mengenal *hover*).
- **Interaksi:** Tekan-tahan singkat pada ikon grip -> memicu satu getaran *haptic* halus (`ImpactFeedbackStyle.Light`), baris sedikit terangkat (*scale* `1.02` + bayangan lembut), lalu geser ke posisi baru. Saat dilepas, urutan baru langsung tersimpan permanen tanpa getaran tambahan.

#### F5. Penyelesaian Tugas & Accomplished Archive
- Ketuk *checkbox* (`20px`, area sentuh `44×44dp`) -> memicu satu *haptic* halus (`ImpactFeedbackStyle.Light`) + animasi coret/pudar ~180ms -> item pindah dari kanvas aktif ke drawer **Accomplished**.
- Drawer **Accomplished** mengelompokkan tugas selesai per hari lokal (`Today`, `Yesterday`, tanggal ringkas), mendukung pemulihan (*restore*) kembali ke daftar aktif via checkbox, *swipe-to-delete* dengan toast `"Entry removed."` + `"Restore"` 3 detik, serta `Clear archive` terkonfirmasi.

#### F6. Edit, Swipe-to-Delete & Kalender Sobek
- **Edit Cepat:** Mengetuk teks tugas membuka *Bottom Sheet* ringkas untuk mengubah judul, level *urgency*, atau *deadline*.
- **Hapus:** Geser baris ke kiri (*swipe-to-delete*) menampilkan aksi hapus berwarna coral dengan satu `ImpactFeedbackStyle.Light` dan *Undo toast* 3 detik.
- **Kalender Sobek (`TearOffCalendarMode`):** Dibuka dari ikon kalender di bilah atas atau widget kalender 4×4. Menggunakan 2-slot deck tanpa geseran lembar belakang, navigasi bulan `<` / `>` di binder spine, pemilih daftar bulan & tahun (`CalendarMonthYearPicker`) saat mengetuk bulan/tahun, catatan tempel 4 warna (`notePaper`), tanpa getaran haptic, dan tanpa tombol tambah pada tanggal/jam yang sudah lewat.

#### F7. Pengingat tenggat Android

- Ketuk lonceng untuk membuka **Reminders**. Pengguna dapat mematikan semua pengingat atau memilih waktu secara terpisah (`1d`, `3h`, `1h`, `10m`, `Due`).
- Jika **Urgent full-screen popup** aktif dan Android mengizinkannya, pilihan `10m` memicu popup 10 menit sebelum tenggat dan `Due` tepat saat tenggat. Jika sakelar popup dimatikan, kedua waktu yang dipilih tetap menghasilkan notifikasi biasa.
- Pilihan lama `30m` berpindah ke `10m` hanya jika sebelumnya aktif. Pilihan lain tetap berlaku.
- **Test urgent popup** menampilkan simulasi dengan satu sumber suara. **Tutup** menghentikan suara dan getaran simulasi.

---

### 1.4 Non-Functional Requirements (NFR)
- **Cold Start:** Aplikasi terbuka dan menampilkan seluruh daftar tugas dalam **< 400ms** tanpa layar *loading* berkedip.
- **Responsivitas UI:** Setiap aksi tambah, centang, dan geser urutan berjalan pada **60–120 FPS** (seluruh animasi di *UI Thread* via Reanimated).
- **Reliabilitas Data:** 100% *offline-first*. Tidak ada data hilang saat aplikasi di-*force close* atau baterai habis mendadak.

---

## Bagian 2: Arsitektur Teknis & Penyimpanan Lokal

### 2.1 Pemilihan Penyimpanan Lokal Super Responsif (ADR)

| Kriteria | `expo-sqlite` (Sync API + WAL Mode) | `react-native-mmkv` (C++ / JSI) |
| :--- | :--- | :--- |
| **Kecepatan Baca/Tulis** | Sangat cepat (~0.2–1ms per operasi sync). | Ekstrem cepat (<0.1–0.3ms, *memory-mapped* C++). |
| **Granularitas Update** | Update per baris (ubah 1 todo atau 1 urutan = tulis 1 baris saja). | Harus *serialize/deserialize* seluruh array JSON tiap ada perubahan. |
| **Ketahanan Data (ACID)** | Transaksional penuh, sangat aman terhadap *crash* / *force close*. | Cepat, tetapi skema relasional & migrasi harus dikelola manual di JS. |
| **Query & Skalabilitas** | Mudah memisahkan query tugas aktif, *completed*, dan arsip ribuan item. | Optimal untuk ribuan item, tapi semua data harus dimuat ke RAM sekaligus. |
| **Kompatibilitas Expo** | Bawaan resmi Expo (jalan di Expo Go maupun Dev Build). | Membutuhkan *custom Dev Build* (`expo prebuild` / Nitro). |

**Keputusan Arsitektur (Hybrid Optimal):**
1. **Data Todo -> `expo-sqlite` (Synchronous API + `WAL Mode`)**: Mendukung panggilan sinkron (`openDatabaseSync`, `getAllSync`, `runSync`) yang langsung menghidrasi state di render pertama (**0 flicker**), menjamin keamanan data ACID saat *force close*, dan hanya menyentuh 1 baris saat *drag-and-drop*.
2. **State In-Memory & Optimistic UI -> `Zustand`**: Semua interaksi UI memperbarui state di memori secara instan (< 1ms), lalu menulis secara sinkron/atomik ke SQLite di belakangnya.
3. **Preferensi Ringan (Tema Dark/Light) -> Tabel `app_prefs` di SQLite** (atau `react-native-mmkv` jika proyek sudah memakai *custom Dev Build*).

Seluruh akses database dibungkus di belakang antarmuka **`TodoRepository`**, sehingga jika suatu saat ingin mengganti mesin penyimpanan ke `mmkv` atau `op-sqlite`, kode UI dan state tidak perlu diubah sama sekali.

---

### 2.2 Tech Stack

- **Core:** React Native + Expo SDK + TypeScript (`strict: true`)
- **Local Database:** `expo-sqlite` (WAL Mode, Synchronous API, `user_version = 2`)
- **State Management:** `zustand`
- **Gesture & Motion:** `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-draggable-flatlist`, `react-native-svg`
- **Bottom Sheet & Picker:** `@gorhom/bottom-sheet`, `@react-native-community/datetimepicker`
- **Feedback & Icons:** `expo-haptics` (terukur/minimal), `lucide-react-native`
- **Typography:** `@expo-google-fonts/dm-sans`, `@expo-google-fonts/lora`

---

### 2.3 Diagram Arsitektur (Offline-First & Optimistic UI)

```text
+-------------------------------------------------------------------+
|                           UI LAYER (RN)                           |
|  BottomBorderInput  |  DraggableTodoList  |  DeadlineBottomSheet  |
|  (Reanimated + Gesture Handler — 60/120fps di UI Thread)          |
+---------------------------------+---------------------------------+
                                  | Action & Selector
                                  v
+-------------------------------------------------------------------+
|                    STATE LAYER (Zustand Store)                    |
|  - activeTodos[] & completedTodos[] (In-Memory Instant Cache)     |
|  - Optimistic Update: UI berubah dulu (<1ms), baru commit ke DB   |
|  - Undo Buffer (menyimpan item terakhir yg dihapus selama 3 dtk)  |
+---------------------------------+---------------------------------+
                                  | Clean Interface
                                  v
+-------------------------------------------------------------------+
|                   DATA LAYER (TodoRepository)                     |
|  - Fractional Indexing Calculator (reorder hanya update 1 row)    |
|  - Auto-Rebalance order_key jika jarak presisi terlalu sempit     |
+---------------------------------+---------------------------------+
                                  | Synchronous SQL (WAL Mode)
                                  v
+-------------------------------------------------------------------+
|                LOCAL STORAGE (SQLite: daily_todo.db)              |
|  PRAGMA journal_mode = WAL;  PRAGMA synchronous = NORMAL;         |
|  Tabel: todos | app_prefs                                         |
+-------------------------------------------------------------------+
```

---

### 2.4 Model Data & Skema Database

#### TypeScript Domain Model (`src/types/todo.ts`)

```ts
export type UrgencyLevel = 'normal' | 'high' | 'urgent';
export type NoteColor = 'yellow' | 'mint' | 'blue' | 'pink';

export interface TodoItem {
  id: string;                 // UUID v4 / nanoid
  title: string;              // Teks tugas (trimmed, non-empty)
  urgency: UrgencyLevel;      // Default: 'normal'
  dueAt: number | null;       // Unix epoch ms, null jika tanpa deadline
  noteColor?: NoteColor;      // Warna kertas catatan kalender (opsional)
  isCompleted: boolean;       // Status selesai
  completedAt: number | null; // Unix epoch ms saat dicentang
  orderKey: number;           // Fractional index (REAL) untuk urutan manual
  createdAt: number;          // Unix epoch ms
  updatedAt: number;          // Unix epoch ms
}

export interface CreateTodoInput {
  title: string;
  urgency?: UrgencyLevel;
  dueAt?: number | null;
  noteColor?: NoteColor;
}
```

#### Skema SQLite (`src/db/schema.ts`, `user_version = 2`)

```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS todos (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  urgency TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal', 'high', 'urgent')),
  due_at INTEGER,
  note_color TEXT DEFAULT NULL,
  is_completed INTEGER NOT NULL DEFAULT 0 CHECK (is_completed IN (0, 1)),
  completed_at INTEGER,
  order_key REAL NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Index untuk load super cepat: aktif diurutkan berdasarkan order_key, selesai berdasarkan completed_at
CREATE INDEX IF NOT EXISTS idx_todos_active_order
  ON todos (is_completed, order_key ASC);

CREATE INDEX IF NOT EXISTS idx_todos_completed_at
  ON todos (is_completed, completed_at DESC);

CREATE TABLE IF NOT EXISTS app_prefs (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
```

#### Strategi Reordering Cepat: *Fractional Indexing*
Alih-alih mengubah kolom `position` pada seluruh baris setiap kali pengguna menggeser 1 tugas (kompleksitas `O(N)` write), gunakan *fractional indexing* (`O(1)` write):
- **Tambah Tugas Baru di Paling Atas:** Ambil `minOrderKey` dari daftar aktif saat ini, lalu set `orderKey = minOrderKey - 1024` (jika daftar kosong, mulai dari `0`).
- **Geser Tugas di Antara Item A dan Item B:** Hitung titik tengah `newOrderKey = (orderKeyA + orderKeyB) / 2`, lalu cukup jalankan `UPDATE todos SET order_key = ? WHERE id = ?` pada **1 baris saja**.
- **Auto-Rebalance:** Jika selisih `Math.abs(orderKeyB - orderKeyA) < 0.0001` (terjadi setelah belasan kali menggeser di celah yang persis sama), jalankan transaksi singkat untuk mereset ulang `order_key` seluruh item aktif dengan jarak kelipatan `1024`.

---

### 2.5 Struktur Direktori Proyek

```text
src/
├── app/
│   ├── RootScreen.tsx          # Kanvas utama: TopBar, BottomBorderInput, DraggableFlatList, Drawer & Kalender
│   └── bootstrap.ts            # Inisialisasi SQLite, store, dan sinkronisasi widget
├── components/
│   ├── BottomBorderInput.tsx   # Signature input garis bawah + inline Urgency & Deadline guard
│   ├── TodoRow.tsx             # Baris tugas (Grip, Checkbox, Title, Urgency dot, Deadline, Swipe)
│   ├── CompletedDrawer.tsx     # Drawer arsip Accomplished terkelompok per tanggal
│   ├── CompletedLogRow.tsx     # Baris arsip dengan restore & swipe-to-delete
│   ├── DeadlineSheet.tsx       # BottomSheet preset & picker tanggal/jam masa depan
│   ├── EditTodoSheet.tsx       # BottomSheet edit judul, urgency, dan deadline
│   ├── ReminderSheet.tsx       # BottomSheet pengingat tenggat & izin Android
│   ├── ThemeSheet.tsx          # BottomSheet keluarga warna Peach/Mint & System/Light/Dark
│   ├── UndoToast.tsx           # Toast 3 detik setelah hapus tugas
│   └── calendar/
│       ├── TearOffCalendarMode.tsx      # Mode layar kalender sobek + koordinator slot & overlay
│       ├── CalendarHeaderCard.tsx       # Banner tanggal + binder spine (<, >, rivet 3D)
│       ├── TearOffMonthSheet.tsx        # 2-slot deck zero-shift, perforasi SVG, peel spring
│       ├── CalendarDayCell.tsx          # Sel tanggal & tata letak sticky note pojok
│       ├── CalendarMonthYearPicker.tsx  # Pemilih daftar bulan (2×6) dan tahun (3×4)
│       ├── DayStickyNoteOverlay.tsx     # Floating date pill, stage sticky note, floating pill bar
│       └── calendarMotion.ts            # Kurva easing & konfigurasi spring kalender
├── db/
│   ├── client.ts               # Inisialisasi expo-sqlite (WAL mode + migrasi user_version)
│   ├── schema.ts               # DDL tabel, index, & migrasi v1 -> v2 (note_color)
│   └── todoRepository.ts       # CRUD + validasi tenggat masa depan + fractional indexing
├── store/
│   └── useTodoStore.ts         # Zustand store (optimistic updates + undo buffer + theme)
├── theme/
│   ├── tokens.ts               # Palet Peach/Mint Light & Dark, tipografi Lora & DM Sans, spacing
│   └── useAppTheme.ts          # Resolver tema aktif terhadap color scheme sistem
├── types/
│   ├── todo.ts                 # Kontrak tipe domain
│   └── widget.ts               # Kontrak snapshot, aksi pending widget, & reminder
├── utils/
│   ├── calendarGrid.ts         # Grid 42 hari, shiftMonth, setMonthYear, isPastCalendarDay
│   ├── dateFormat.ts           # Format ringkas ("Today, 18:00", "Tomorrow", deteksi overdue)
│   ├── emptyStateCopy.ts       # Copy editorial berbasis waktu & jumlah selesai
│   ├── groupCompletedByDate.ts # Pengelompokan arsip per tanggal lokal
│   ├── id.ts                   # Generator ID aman lintas platform
│   ├── keyboard.ts             # Helper dismiss keyboard sebelum membuka sheet/drawer
│   ├── keyboardRunner.ts       # Koordinator keyboardDidHide + fallback timeout
│   ├── orderKey.ts             # Fungsi murni hitung midpoint & cek rebalance
│   ├── placeholderPool.ts      # 20 sugesti tugas berbasis slot waktu lokal
│   └── todoForm.ts             # Validasi submit, isPastDeadline, createDefaultCustomDeadline
└── widget/
    ├── nativeWidgetBridge.ts   # Jembatan modul native Android (widget, kalender, reminder)
    ├── widgetSerializer.ts     # Serialisasi snapshot & parser antrean pending
    └── widgetSyncController.ts # Rekonsiliasi idempoten widget/Larvis <-> SQLite <-> Zustand
```

---

### 2.6 Rencana Implementasi Bertahap

1. **Fase 1 — Pondasi Data & Logic:** Setup Expo + TypeScript strict, `expo-sqlite` (WAL mode + Sync API), `todoRepository.ts`, utilitas *fractional indexing*, dan *unit test* untuk tambah, reorder, *rebalance*, serta *toggle complete*.
2. **Fase 2 — Kanvas Utama & Interaksi Inti:** Bangun `theme/tokens.ts`, `BottomBorderInput` (*auto-focus*, submit via keyboard `Done`), `DraggableTodoList` dengan `TodoRow`, dan drawer arsip selesai. Kanvas utama hanya menampilkan todo aktif.
3. **Fase 3 — Metadata Opsional & Aksi Cepat:** Tambahkan pemilih *Urgency* inline, `DeadlineSheet` (preset + picker), indikator *overdue*, `EditTodoSheet`, serta *swipe-to-delete* dengan `UndoToast`.
4. **Fase 4 — Polish & Build HP:** Tambahkan *haptic feedback*, animasi transisi Reanimated (*strikethrough* + layout spring), verifikasi performa *force close*, lalu build ke perangkat HP.


### Larvis reversible task bridge

The partner supports prepared, idempotent add/complete operations with exact conditional inverses. This is a negotiated capability; existing confirmed calls stay compatible. No schema/version/data reset is performed. Durable metadata uses reserved app_prefs entries. A private writer process avoids mixing Android and Expo SQLite libraries in one process, while widget/JS reconciliation follows committed state.

Native/JS tests and debug ARM64 build pass; live IPC and device data-retention QA remain pending. No location/notification/accessibility permission flow was introduced.

Partner release ARM64 build including the updated JS bundle also passed offline (36,928,005 bytes); no device installation/QA was performed.
