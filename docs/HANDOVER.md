# Daily Todo App — Development Handover

## Investigasi ANR kalender di Galaxy A34 · 25 Desember 2026, 17.38 WIB

Android mencatat dua ANR pada 16.54 dan 16.56 WIB. Keduanya menunggu `MotionEvent` selama 10 detik di `MainActivity`. Satu jejak menunjukkan `syncAndDrawFrame`, satu lagi pembaruan sinkron Reanimated saat SVG mengirim event layout. Keduanya mendahului APK pukul 17.05. Di APK 17.05, membuka dan menutup kalender tiga kali dengan tema Winter memicu 1.752 kegagalan `synchronouslyUpdateUIProps` terhadap view yang sudah dilepas. Dialog ANR sendiri tidak muncul lagi dalam pengujian, jadi hubungan dengan kedua ANR lama belum bisa dipastikan.

- `SeasonalEnvironment.tsx` memakai satu jam `Animated.loop` dengan native driver untuk partikel latar. Kurva ayunan dan kedipan diinterpolasi dari 101 sampel. Saat layar tertutup, animasi berhenti dan partikel dilepas. Gradasi SVG statis tetap terpasang dengan opacity nol agar tidak memicu layout baru saat kalender dilepas.
- `TearOffMonthSheet.tsx` menyimpan hasil gambar kedua lembar di tekstur Android selama kalender terbuka. Grid dihitung ulang saat bulan atau tahun berubah. Sel kosong tidak ikut diperbarui setiap menit. Gestur, durasi, tema dan data tugas tetap sama.
- Untuk mengulang tes ADB di Galaxy A34 dengan tema Winter dan layar 1080 px, buka daftar utama, tutup keyboard dan jalankan `bash scripts/check-calendar-anr.sh 729 138`. Argumen adalah posisi piksel tombol kalender. Sesuaikan keduanya jika tata letak perangkat berbeda.
- APK rilis ARM64 dipasang dengan `adb install -r` pada 17.36 WIB. Dua putaran masing-masing tiga kali buka-tutup menghasilkan 0 kegagalan pembaruan sinkron. Ada satu peringatan 44 frame terlewat di putaran pertama. Uji 40 sobekan dari Desember 2026 sampai April 2030 berhasil tanpa ANR atau crash. Waktu frame p95 saat uji sobek 23 ms. Popup tanggal, blur, pemilih bulan, tombol Back dan gerak partikel diperiksa tanpa mengubah tugas.
- `npm run check` lulus (83 tes JS). `:app:testDebugUnitTest` lulus dengan hasil Gradle tersimpan (34 tes). APK berada di `android/app/build/outputs/apk/release/app-release.apk`.

## Optimasi Performa Sobek Kalender (Anti-Lag/ANR) & Topper Pin Musiman Organik · 25 Desember 2026

Menghilangkan *delay* berat dan ANR (`Daily Todo isn't responding`) saat menyobek lembar bulan kalender serta mengganti hiasan pin seragam dengan topper musiman organik yang tersebar pseudo-acak secara alami di dalam aplikasi dan widget Android:

- **Eliminasi akar masalah lag & ANR pada kalender (`src/components/seasonal/SeasonalEnvironment.tsx`, `src/components/calendar/CalendarDayCell.tsx`, `src/components/calendar/TearOffMonthSheet.tsx`, `src/app/RootScreen.tsx`, `src/components/CompletedDrawer.tsx`, `src/components/calendar/TearOffCalendarMode.tsx`):**
  - Menghapus `504` native `RNSVGSvgView` + `504` worklet Reanimated yang sebelumnya terpasang di dalam 84 sel kalender (menghapus `<SeasonalBurst>` dari `CalendarDayCell` dan membungkus sel dengan `memo(...)`).
  - Mengganti `key={dateKey(date)}` pada grid 42 sel `TearOffMonthSheet` menjadi `key={slotIndex}` (`0..41`) dengan fallback konstan `EMPTY_TODOS`, sehingga pergantian bulan melakukan pembaruan prop *in-place* tanpa unmount/remount 42 sub-pohon native setiap sobekan.
  - Mengganti seluruh partikel SVG pada `SeasonalEnvironment.tsx` menjadi `<View>` murni (`ParticleView`, 0 `RNSVGSvgView` pada animasi), membuat `SeasonalBurst` dan `SeasonalTearCascade` *self-unmounting* (0 view/worklet saat diam), membatasi `SeasonalAtmosphere` ke 8 partikel (4 saat `subtle`), serta menambahkan prop `active` sehingga maksimal hanya satu atmosfer layar aktif berjalan pada satu waktu (`RootScreen`, `CompletedDrawer`, `TearOffCalendarMode`).
  - Menghapus `needsOffscreenAlphaCompositing` permanen pada kedua `sheetSlot` dan mengganti `withSpring` asimtotik (~600ms *tail*) pada akhir sobekan dengan `withTiming` berbasis kecepatan (`110–200ms`, `Easing.out(Easing.quad)` / `Easing.in(Easing.quad)`) sembari langsung memicu `SeasonalTearCascade` saat jari dilepas.
- **Topper pin musiman organik pseudo-acak (`src/utils/calendarGrid.ts`, `src/components/seasonal/SeasonalEnvironment.tsx`, `src/components/calendar/CalendarDayCell.tsx`, `src/components/calendar/DayStickyNoteOverlay.tsx`, `android/app/src/main/java/com/dailytodo/app/widget/CalendarCellPainter.kt`):**
  - Menambahkan hash deterministik FNV-1a `getPinTopperVariant(key)` (dan pasangan identik bit-for-bit `topperVariant(key)` di Kotlin) yang secara alami membiarkan ~30% pin bersih (`0`) dan memberi ~70% pin tiga variasi topper organik (`1`: tumpukan penuh, `2`: miring kiri, `3`: miring kanan + aksen).
  - `SeasonalPinTopper` (pure `<View>`) dan `CalendarCellPainter.drawPinTopper` (Canvas) menampilkan gundukan salju menumpuk & tetesan es di **Winter**, kelopak sakura di **Spring**, daun gugur russet/ochre di **Autumn**, serta tetesan embun / kunang-kunang di **Summer** (tanpa menutupi lencana `!` pada tugas terlewat di widget). Tema klasik `Peach` & `Mint` tetap bersih (`season === null`).

### Verifikasi build & instalasi · 25 Desember 2026 (17.05 WIB)

- **TypeScript & JS Tests (`npm run check`):** `tsc --noEmit` 0 error; **83/83** tes JS lulus (termasuk uji baru `getPinTopperVariant` di `tests/calendarGrid.test.mjs`).
- **Android Unit Tests (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:testDebugUnitTest --offline`):** `BUILD SUCCESSFUL in 13s`.
- **Android Release Build (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --offline --max-workers=2`):** `BUILD SUCCESSFUL in 1m 41s`; `android/app/build/outputs/apk/release/app-release.apk` (`37,037,866 bytes`, SHA-256 `03f6833d0fd1ea7400389e221db0a27e34fe2773f2eb4fbdd0624de0d478a241`).
- **Instalasi Perangkat (`adb -s RRCWB01YXXZ install -r android/app/build/outputs/apk/release/app-release.apk`):** `Success` di Samsung `SM_A346E` (`RRCWB01YXXZ`) tanpa menghapus data pengguna.

## Tema Musiman (`Live Season` + 4 Musim Manual) & Lingkungan Interaktif · 25 Desember 2026

Menambahkan sistem tema 4 musim belahan utara (Spring, Summer, Autumn, Winter) beserta mode otomatis `Live Season` dan efek lingkungan musiman di seluruh aplikasi dan widget Android, sementara tema klasik `Peach` dan `Mint` dibiarkan tetap utuh:

- **Engine tema & palet musiman (`src/types/todo.ts`, `src/theme/tokens.ts`, `src/theme/useAppTheme.ts`, `src/db/todoRepository.ts`, `src/components/ThemeSheet.tsx`):**
  - Menambahkan 5 keluarga tema baru: `seasonal` (**Live Season**, mengikuti siklus meteorologis belahan utara secara real-time: Mar–Mei Spring, Jun–Agu Summer, Sep–Nov Autumn, Des–Feb Winter, dan memperbarui otomatis saat pergantian tanggal/app resume) serta pilihan manual terkunci `spring`, `summer`, `autumn`, dan `winter`—masing-masing dengan varian `System`, `Light`, dan `Dark` sendiri.
  - `ThemeSheet.tsx` dibagi menjadi **Classic** (`Peach`, `Mint`), **Seasons** (kartu unggulan `Live Season` dengan keterangan musim aktif saat ini + grid 2×2 `Spring`/`Summer`/`Autumn`/`Winter`), dan **Appearance** (`System`/`Light`/`Dark`).
- **Lingkungan & efek interaktif musiman di seluruh aplikasi (`src/components/seasonal/SeasonalEnvironment.tsx`, `RootScreen.tsx`, `CompletedDrawer.tsx`, `TodoRow.tsx`, `CalendarHeaderCard.tsx`, `TearOffCalendarMode.tsx`, `TearOffMonthSheet.tsx`, `CalendarDayCell.tsx`, `DayStickyNoteOverlay.tsx`):**
  - `SeasonalAtmosphere`: partikel halus berbasis UI-thread Reanimated 4 (`pointerEvents="none"`, mematuhi `useReducedMotion`) di layar utama, drawer arsip, dan kalender—salju turun di Winter, daun maple/ginkgo di Autumn, kelopak sakura di Spring, dan sun-motes / kunang-kunang bercahaya di Summer.
  - `SeasonalHeaderBadge`, `SeasonalSpineDecoration` (tumpukan salju pada binder spine di Winter, kelopak/daun di musim lain), dan 8 ilustrasi botani musiman baru pada `CalendarHeaderCard` (termasuk bunga bersalju di Winter + halo radial bercahaya di semua varian Dark).
  - `SeasonalBurst` (percikan 6 partikel musiman saat mencentang todo di daftar utama/popup kalender atau mengetuk sel kalender) dan `SeasonalTearCascade` (hujan partikel dari garis perforasi saat menyobek lembar bulan kalender).
- **Paritas penuh pada Widget & Popup Android (`WidgetModels.kt`, `WidgetThemePalette.kt`, `TearOffCalendarWidgetProvider.kt`, `CalendarCellPainter.kt`, `CalendarDayPopupActivity.kt`, `colors.xml`, `values-night/colors.xml`, `res/drawable/`):**
  - Menambahkan `WidgetSeason`, preferensi `SEASONAL_*` & `{SPRING,SUMMER,AUTUMN,WINTER}_*` lengkap dengan resolusi `Live Season` otomatis saat tanggal berubah, resource warna & drawable shape per musim, 8 VectorDrawable bunga musiman (termasuk bunga bersalju di Winter dan radial glow `aapt:attr` pada varian Dark), serta lapisan salju tipis di tepi atas sticky note widget kalender saat Winter.

### Verifikasi build & instalasi · 25 Desember 2026 (16.51 WIB)

- **TypeScript & JS Tests (`npm run check`):** `tsc --noEmit` 0 error; **82/82** tes JS lulus (termasuk uji 12 bulan `getSeasonForDate`, `Live Season`, tema musiman manual & klasik di `tests/theme.test.mjs`, serta persistensi SQLite di `tests/todoRepository.test.mjs`).
- **Android Unit Tests (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:testDebugUnitTest --offline`):** `BUILD SUCCESSFUL in 30s` (termasuk uji `WidgetSeason.forMonth` dan `WidgetThemePreference.resolvedConcrete` di `WidgetModelsAndOverlayTest.kt`).
- **Android Release Build (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --offline --max-workers=2`):** `BUILD SUCCESSFUL in 1m 52s`; `android/app/build/outputs/apk/release/app-release.apk` (`37,033,338 bytes`, SHA-256 `b9de7b7e7a0488037507fdece4bc7067f253df2fd2deaa534f9aa16e976e7c66`).
- **Instalasi Perangkat (`adb -s RRCWB01YXXZ install -r android/app/build/outputs/apk/release/app-release.apk`):** `Success` di Samsung `SM_A346E` (`RRCWB01YXXZ`) tanpa menghapus data pengguna.

## Status selesai & terlewat pada widget kalender + konsistensi aplikasi · 25 Desember 2026

Menampilkan riwayat tugas selesai (`done`) dan menandai tegas tugas belum selesai yang terlewat (`overdue`) pada widget kalender, popup hari native, serta kalender di dalam aplikasi:

- **Pipeline data kalender & toggle dua arah (`SqliteBootstrapReader.kt`, `WidgetStorage.kt`, `WidgetModels.kt`, `WidgetActionWriter.kt`, `LarvisBridgeProvider.kt`, `src/types/widget.ts`, `src/widget/widgetSerializer.ts`, `src/widget/widgetSyncController.ts`, `src/db/todoRepository.ts`):**
  - Menambahkan `SqliteBootstrapReader.readCalendarSnapshot` + `readTodoById` dan `WidgetStorage.applyCalendarPendingOverlay` agar widget kalender menampilkan seluruh tugas bertenggat (`due_at IS NOT NULL`, aktif maupun selesai) dengan urutan aktif di depan dan selesai tetap tampak, sementara `WidgetSnapshot.activeTodos` pada widget daftar tetap aktif-saja.
  - Menambahkan aksi `PendingWidgetAction.Uncomplete` / `WidgetStorage.uncompleteTodoFromWidget` dan `SqliteTodoRepository.uncompleteTodo` sehingga centang pada tugas selesai di popup kalender dapat dibuka kembali (reopen) dan tersinkron ke SQLite serta kedua widget.
- **3 status visual sel kalender (`CalendarCellPainter.kt`, `TearOffCalendarWidgetProvider.kt`, `CalendarDayCell.tsx`, `TearOffMonthSheet.tsx`, `TearOffCalendarMode.tsx`):**
  - **Terlewat & belum selesai (`overdue`, prioritas tertinggi):** bingkai koral `#C44F48` + lencana `!` koral di sudut kanan atas sticky note agar tugas terlewat tidak pernah tertutup oleh tugas selesai di hari yang sama.
  - **Aktif mendatang (`upcoming`):** pin koral klasik dengan garis catatan (widget) atau judul (app).
  - **Selesai (`done`):** opacity lebih tenang, pin hijau sage `#4D8B68`, dan ikon centang `✓` di dalam sticky note. Hitungan `"N pinned"` di banner widget kini menghitung tugas belum selesai saja agar selaras dengan `pinnedCount` di aplikasi.
- **Kartu hari pada popup (`CalendarDayPopupActivity.kt`, `DayStickyNoteOverlay.tsx`):**
  - Mengurutkan kartu tugas `overdue` → `upcoming` → `done`. Kartu selesai memakai pin & lingkaran centang hijau sage penuh dengan coretan dan metadata `HH:mm · done` (non-edit hingga di-uncheck), sedangkan kartu terlewat memakai bingkai & ring centang koral dengan metadata `HH:mm · overdue`.

- **Scroll adaptif popup overflow & peningkatan tipografi percakapan (`CalendarDayPopupActivity.kt`, `activity_calendar_day_popup.xml`, `DayStickyNoteOverlay.tsx`, `CalendarHeaderCard.tsx`, `TearOffMonthSheet.tsx`, `DeadlineSheet.tsx`, `strings.xml`, `lora_medium_italic.ttf`):**
  - Menghapus outer `ScrollView` bersarang di `activity_calendar_day_popup.xml` dan mengganti daftar catatan dengan `MaxHeightScrollView` kustom yang membatasi tinggi secara akurat berbasis tinggi viewport aktual (dikurangi inset IME/system bars), dilengkapi *vertical fading edge* (`16dp`) dan scrollbar halus, serta `EditText` multiline dengan batas baris adaptif (`4–6` baris) + *touch handoff* agar teks panjang tetap bisa digulir di dalam sticky note.
  - Pada `DayStickyNoteOverlay.tsx`, `notesScroll` dan `stickyEditor` kini memakai batas tinggi adaptif berdasarkan `useWindowDimensions` + tinggi keyboard aktif, dengan `nestedScrollEnabled`, `fadingEdgeLength={28}`, dan `scrollEnabled` pada `TextInput`.
  - Menyalin `Lora_500Medium_Italic.ttf` ke `android/app/src/main/res/font/lora_medium_italic.ttf` agar popup native memakai pasangan editorial `Lora Medium` + `Lora Medium Italic` + `DM Sans` yang seragam dengan aplikasi.
  - Memperhalus bahasa antarmuka kalender agar lebih hangat & seperti mengobrol tanpa berlebihan (`"This page has turned."` + `"Nothing was pinned here — leave it light."`, `"Pin a little note"`, `"Leave a note for today"`, `"Look back on ..."`, `"That hour's already behind us — pick one still ahead."`, `running late` / `all done`, dan tahun bergaya `Lora Italic` di samping bulan `Lora Medium`).

### Verifikasi build & instalasi · 25 Desember 2026 (16.28 WIB)

- **TypeScript & JS Tests (`npm run check`):** `tsc --noEmit` 0 error; **80/80** tes JS lulus (termasuk uji baru `uncompleteTodo` di `tests/todoRepository.test.mjs` dan replay `'uncomplete'` di `tests/widgetSync.test.mjs`).
- **Android Unit Tests (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:testDebugUnitTest --offline`):** `BUILD SUCCESSFUL in 23s` (memverifikasi `MaxHeightScrollView`, `@font/lora_medium_italic`, serta uji `PendingWidgetAction.Uncomplete` dan `applyCalendarPendingOverlay` di `WidgetModelsAndOverlayTest.kt`).
- **Android Release Build (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --offline --max-workers=2`):** `BUILD SUCCESSFUL in 1m 30s`; `android/app/build/outputs/apk/release/app-release.apk` (`36,926,133 bytes`, SHA-256 `690cc916d029ed5c2c5684fb54f45dab7dcd73a273bbb74ced9b4a8b56ce570d`).
- **Instalasi Perangkat (`adb -s RRCWB01YXXZ install -r android/app/build/outputs/apk/release/app-release.apk`):** `Success` di Samsung `SM_A346E` (`RRCWB01YXXZ`) tanpa menghapus data pengguna.

## Rilis v0.2.0 · Kalender sobek, popup hari widget, bunga per-tema & proteksi tenggat · 24 Desember 2026

Versi resmi aplikasi dinaikkan dari `0.1.0` (`versionCode 1`) ke **`0.2.0` (`versionCode 2`)** pada `package.json`, `package-lock.json`, `app.json`, dan `android/app/build.gradle` serta ditandai dengan git tag `v0.2.0`.

Pembaruan UX, visual, fisika gerak, serta proteksi tenggat waktu lampau di seluruh permukaan aplikasi dan native Android:

- **Zero-shift 2-slot deck & fisika peel (`TearOffMonthSheet.tsx`, `TearOffCalendarMode.tsx`, `calendarMotion.ts`):**
  - Menghapus `key={YYYY-MM}` agar kalender tidak remount tiap ganti bulan; `Slot 0` dan `Slot 1` sama-sama duduk 1:1 di `StyleSheet.absoluteFill` sehingga lembar bulan berikutnya sudah berada tepat di posisinya tanpa geseran saat lembar depan selesai disobek.
  - Menambahkan 2 lapisan tepi tumpukan kertas dekoratif (`-4px`, `-8px`), perforasi titik mikro SVG, dan bayangan tipis berbasis GPU `opacity` pada lembar belakang (tanpa animasi `elevation`).
  - Gestur `Gesture.Pan()` dimemoize dengan proyeksi momentum (`velocity` + `distance`), rotasi peel diagonal hingga `±14°`, handoff kecepatan ke `withSpring`, batal otomatis saat flick ke atas, dan pergeseran arah (`180ms`, `EASE_OUT`) hanya pada grid tanggal untuk perpindahan non-sobek.
- **Binder spine navigation, Month/Year picker & desain ulang kartu hari (`CalendarHeaderCard.tsx`, `CalendarMonthYearPicker.tsx`, `CalendarDayCell.tsx`, `DayStickyNoteOverlay.tsx`):**
  - Menghapus teks `SHEET XX/12` dan baris inisial bulan `J..D`. Tombol `<` dan `>` dipindah ke ujung kiri-kanan **binder spine** bersama dua rivet 3D; mengetuk nama **Bulan** atau **Tahun** pada kertas membuka `CalendarMonthYearPicker` (daftar bulan lengkap 2×6 dan daftar tahun 3×4).
  - Pil `Today` ditempatkan di kanan atas banner saat di luar hari ini, dan baris aksi bawah memakai `Lora Italic`.
  - `CalendarDayCell` memusatkan tanggal reguler dengan lingkaran aksen pada Today, serta memindahkan angka ke pojok kiri atas pada tanggal ber-catatan agar sticky note kotak miring lebih lega.
  - `DayStickyNoteOverlay` memakai *floating date pill*, *stage card* berangka tanggal di kiri atas + sticky note ber-pushpin 3D (tanpa garis bawah input di dalam catatan), chip jam & urgency, serta *floating pill bar* di bawah.
- **Calm haptic restraint (`TearOffMonthSheet.tsx`, `DayStickyNoteOverlay.tsx`, `RootScreen.tsx`, `BottomBorderInput.tsx`, `TodoRow.tsx`, `ThemeSheet.tsx`, `ReminderSheet.tsx`, `CompletedLogRow.tsx`, `WidgetQuickCaptureActivity.kt`):**
  - Menghapus getaran saat sobek kalender, simpan catatan, buka drawer, lepas drag, toggle kontrol input/tema/pengingat/arsip, serta 6 `CLOCK_TICK` pada popup widget cepat.
  - Menyisakan satu `ImpactFeedbackStyle.Light` pada centang selesai (hanya saat menyelesaikan), mulai drag-reorder, dan swipe hapus di daftar utama.
- **Eliminasi ghost shadow Android, frosted blur lembar kalender & transisi tutup terkendali (`TearOffCalendarMode.tsx`, `TearOffMonthSheet.tsx`, `DayStickyNoteOverlay.tsx`, `CalendarMonthYearPicker.tsx`, `CalendarDayCell.tsx`, `CalendarHeaderCard.tsx`):**
  - Menghapus seluruh `elevation` pada komponen kalender (`rg -n "elevation" src/components/calendar/` = 0) dan menggantinya dengan canvas `boxShadow` + `needsOffscreenAlphaCompositing` pada grup overlay/lembar agar bayangan ikut menyatu ke tekstur alpha tunggal tanpa meninggalkan garis abu-abu (*ghost shadow*) saat ditutup di Android Fabric.
  - Mengganti animasi `entering`/`exiting` terpisah pada `DayStickyNoteOverlay`, `CalendarMonthYearPicker`, dan `TearOffCalendarMode` dengan animasi UI-thread terkendali berbasis `SharedValue` (`195ms`/`160ms` untuk kartu hari, `195ms`/`155ms` untuk picker, `190ms`/`155ms` untuk mode kalender) yang hanya melepas mount lewat `scheduleOnRN` setelah animasi selesai.
  - Menambahkan efek *frosted blur* GPU-native di belakang overlay melalui transisi CSS C++ Reanimated 4 (`filter: blur(0) <-> blur(6.5)` + `opacity: 1 <-> 0.42`, `185ms`, mematuhi `useReducedMotion`) pada isi lembar kalender di bawah perforasi titik, serta menonaktifkan gestur pan selama overlay terbuka (`Gesture.Pan().enabled(!frosted)`).
  - Mengukur posisi `deckTop` dari container kalender dan meneruskannya sebagai `topOffset` dengan spacer `flexShrink: 1` serta batas `maxHeight: 206` pada daftar catatan, sehingga pil tanggal tidak pernah menumpuk di atas binder spine/banner atas dan tetap terangkat mulus di atas keyboard Android saat mengedit.
- **Proteksi tenggat waktu lewat di semua jalur pembuatan to-do:**
  - Utility & data boundary: `isPastDeadline`, `canSubmitTodo`, `createDefaultCustomDeadline` (`src/utils/todoForm.ts`), `isPastCalendarDay`, `setMonthYear`, `yearPageStart` (`src/utils/calendarGrid.ts`), serta penegakan di `useTodoStore.ts` dan `todoRepository.ts` (`create`, `createFromWidget`, `update`, `updateFromWidget`).
  - UI App: `BottomBorderInput.tsx` (deteksi draf kadaluarsa `· passed` + nonaktifkan `Add`), `DeadlineSheet.tsx` (default slot waktu mendatang + pesan `"Choose a time still ahead."`), dan mode kalender (tanggal lampau menyembunyikan tombol `+` / `Pin a task`, tap tanggal lampau kosong tidak membuka modal, dan editor hari ini menolak jam yang sudah lewat).
  - Android Native: `WidgetDateFormatter.kt`, `WidgetQuickCaptureActivity.kt` (menghapus default jam `18:00` yang sudah lewat di sore/malam + validasi submit), `WidgetStorage.kt`, `TearOffCalendarWidgetProvider.kt` (`monthOnly=true` pada sel lampau kosong), `ReversibleTodoEngine.kt`, `LarvisBridgeProvider.kt`, dan `strings.xml`.

- **Popup hari native pada widget kalender, bunga per-tema bercahaya & penghapusan hint tear-off (`CalendarDayPopupActivity.kt`, `TearOffCalendarWidgetProvider.kt`, `TearOffMonthSheet.tsx`, `CalendarHeaderCard.tsx`):**
  - Menambahkan `CalendarDayPopupActivity` (`activity_calendar_day_popup.xml`, terdaftar di `AndroidManifest.xml` dan `plugins/withDailyTodoWidget.cjs` lewat `ensureCalendarDayPopupActivity`) sehingga mengetuk tanggal mana pun pada widget kalender (atau tombol `+`) membuka popup translucent native yang menyerupai `DayStickyNoteOverlay` dalam aplikasi (floating date pill, stage card, sticky note editor miring ber-pushpin, swatch warna, chip jam & urgency, centang/hapus langsung, dan validasi tenggat waktu lampau) tanpa membuka `MainActivity`.
  - Mempertahankan `noteColor` di seluruh alur sinkronisasi create/update antara widget dan SQLite/JS (`WidgetModels.kt`, `WidgetStorage.kt`, `WidgetActionWriter.kt`, `src/types/widget.ts`, `src/widget/widgetSerializer.ts`, `src/widget/widgetSyncController.ts`, `src/db/todoRepository.ts`).
  - Menghapus teks `"PULL TO TEAR OFF"` dan ikon panah bawah dari lembar kalender dalam aplikasi (`TearOffMonthSheet.tsx`).
  - Mengganti `PaperDaisy` tunggal menjadi 4 aset bunga botani khusus per-tema (`peach-light`: peach blossom, `peach-dark`: ember lotus bercahaya dengan halo radial, `mint-light`: meadow daisy, `mint-dark`: bioluminescent moonflower dengan halo radial) baik di SVG dalam aplikasi (`CalendarHeaderCard.tsx`) maupun 4 VectorDrawable Android (`calendar_flower_*.xml` dengan `aapt:attr` radial gradient pada varian dark).

### Verifikasi build & instalasi · 24 Desember 2026 (20.14 WIB)

- **TypeScript & JS Tests (`npm run check`):** `tsc --noEmit` 0 error; **78/78** tes JS lulus (termasuk uji tambahan `noteColor` di `tests/todoRepository.test.mjs` dan `ensureCalendarDayPopupActivity` di `tests/widgetPlugin.test.mjs`).
- **Audit `elevation` Kalender (`rg -n "elevation" src/components/calendar/`):** `0` kecocokan.
- **Android Unit Tests (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:testDebugUnitTest --offline`):** `BUILD SUCCESSFUL in 26s` (termasuk uji `noteColor` round-trip di `WidgetModelsAndOverlayTest.kt`).
- **Android Release Build (`./android/gradlew -Dorg.gradle.java.home=/usr/lib/jvm/java-17-openjdk -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --offline --max-workers=2`):** `BUILD SUCCESSFUL in 1m 33s`; `android/app/build/outputs/apk/release/app-release.apk` (`36,830,897 bytes`, SHA-256 `8800ad54a5023710b718ce09b26ad7d0e35f21843247880dc9a0095f63412767`).
- **Instalasi Perangkat (`adb -s RRCWB01YXXZ install -r android/app/build/outputs/apk/release/app-release.apk`):** `Success` di Samsung `SM_A346E` (`RRCWB01YXXZ`) tanpa menghapus data pengguna.

## Kalender sobek (iterasi awal) · 24 Desember 2026

Home membuka daftar todo. Ikon kalender di sebelah lonceng menampilkan `TearOffCalendarMode` di atas Home sehingga draf input tetap tersimpan. Tombol kembali Android menutup kartu hari lalu kembali ke daftar. Kartu menggunakan aksi Zustand yang sama dengan Home. Deadline tanpa pilihan jam mengikuti preset 23.59 lokal.

- Kalender memakai Lora untuk tanggal, DM Sans untuk isi, serta palet Peach atau Mint sesuai preferensi Home. Nilai warna catatan tetap berupa nama, sehingga tampilan baru berlaku untuk catatan yang sudah ada. Widget memakai `WidgetThemePalette`. Lihat [panduan desain](DESIGN.md#kalender-sobek-dan-widget-daily-todo--calendar).
- `calendarMotion.ts` mengatur fade 180/140 ms dan pengembalian lembar tanpa pantulan. Hanya gerakan jari yang menggeser atau memiringkan kertas. Aplikasi menunggu intent awal sebelum menentukan fokus keyboard Home atau editor.
- `src/db/schema.ts` memigrasikan v1 ke v2 dalam transaksi dengan `ALTER TABLE todos ADD COLUMN note_color TEXT DEFAULT NULL`. Warna lama ditentukan dari karakter terakhir ID. Bridge Undo menerima WAL v1 dan v2, termasuk token lama. Warna ikut dalam snapshot Undo.
- `WidgetStorage` menyimpan antrean sebelum mengirim aksi widget ke penulis SQLite privat di proses `:larvis_undo`. Jika database belum siap, penulisan gagal, atau ada antrean lama, kedua widget memakai perubahan tertunda dan JS merekonsiliasinya berurutan saat aktif. Zustand membaca ulang SQLite setelah notifikasi native dan saat aplikasi kembali aktif.
- `DailyTodoWidgetUpdater.updateAllWidgets` memperbarui daftar, kalender, dan pengingat. `TearOffCalendarWidgetProvider` membaca SQLite melalui `SqliteBootstrapReader` dengan fallback snapshot. Preferensi `tear_off_months` menyimpan bulan per ID saat menelusuri bulan lain. Today kembali mengikuti bulan perangkat. Pergantian tanggal, jam, zona waktu, dan pembaruan 30 menit memicu render.
- `MainActivity` meneruskan intent awal dan `onNewIntent` ke `DailyTodoWidgetNotifier`. JS mengambil permintaan sekali. `openMode=calendar` dan `focusDate=YYYY-MM-DD` membuka kartu hari, `autoCompose=true` membuka editor, dan `monthOnly=true` menampilkan lembar bulan. Tanggal dibaca memakai kalender lokal.
- Tes JS mencakup migrasi, persistensi, intent dan tanggal lokal. Tes JVM mencakup grid, perubahan tahun, aksi native dan token. Jalankan `npm run check` lalu `./gradlew :app:testDebugUnitTest :app:assembleDebug` dari `android/` dengan JDK 17 untuk bagian native.

### Verifikasi kalender di Galaxy A34

- TypeScript lulus. Seluruh 72 tes JS dan 29 tes JVM lulus. Build debug serta rilis ARM64 berhasil. APK rilis dipasang dengan `adb install -r` pada 24 Desember 2026 pukul 18.29 WIB.
- `dumpsys appwidget` menunjukkan dua instance aktif pada profil utama. Widget Todo berada di halaman semula dan kalender di halaman terakhir. Ketukan tanggal 17 dan 29 membuka kartu yang sesuai. Input Home tidak mengambil fokus ketika kartu hari terbuka dari widget.
- Uji mencakup gestur pendek, sobekan Desember ke Januari, panah, strip bulan, Today, tambah, edit judul dan warna, centang dari widget daftar, pulihkan, serta hapus dari kalender. Kedua widget mengikuti perubahan. Entri sementara dihapus dan dua todo aktif awal masih tampil. Preferensi kembali ke Mint System.
- Perforasi memakai resource warna aksen. Latar kalender memakai ImageView agar One UI memperbarui kertas bersama warna teks. Pergantian Peach Dark ke Mint System sudah diperiksa di launcher. Log crash kosong sejak instalasi terakhir. Rollover tengah malam dan frame rate belum diukur pada perangkat.

## Status · 20 Desember 2026

Build rilis ARM64 `com.dailytodo.app` terpasang sebagai pembaruan di Samsung Galaxy A34 tanpa menghapus data. Ikon dan layar pembuka memakai centang mint, titik peach, dan latar `#102F2C`. [Panduan desain](DESIGN.md#identitas-aplikasi) mencatat aset sumber. Saat mengganti aset, selaraskan `app.json` dengan ikon launcher, gambar pembuka, dan warna di `android/app/src/main/res/`.

Di **Reminders**, `10m` menggantikan `30m`. Pilihan `Due` tetap terpisah. Simulasi dan pengingat terjadwal masing-masing memakai satu sumber suara.

### Menyiapkan checkout baru

Git menyimpan sumber Expo, proyek Android, Gradle wrapper, dan pengujian. Jalankan `npm ci` lalu `npm run check` dari root proyek. Untuk tes native, gunakan JDK 17 dan jalankan `./gradlew :app:testDebugUnitTest` dari `android/`.

Konfigurasi build saat ini memakai `android/app/debug.keystore` untuk varian debug dan rilis internal. Simpan keystore di luar Git dan pulihkan salinan asli sebelum membuat APK pembaruan untuk perangkat yang sudah terpasang. File lokal, database, dan hasil build tidak termasuk dalam commit.

## Arsip widget · 28 November 2026

- **Fase:** Android Home Screen Widget (Direct Bottom-Border Input + Selektor Urgency & Deadline di Atas Input) selesai dikompilasi dan terpasang di perangkat.
- **Waktu:** 2026-11-28 16:15 WIB.
- **Status Perangkat:** **Build terbaru sudah terpasang di HP (`com.dailytodo.app`)** — `android/app/build/outputs/apk/release/app-release.apk` (`97,563,333 bytes`, SHA-256 `1e78091a03a92257819c3f01986e751fa8d211d32fd313f2fe5453bd528cafc4`) diinstal via `adb install -r` tanpa menghapus data pengguna. Pengujian langsung dilakukan oleh pengguna.
- **Package Android:** `com.dailytodo.app` (`versionName 0.1.0`, `versionCode 1`).
- **Perangkat uji:** Samsung SM-A346E, Android 16 / API 36 (`RRCWB01YXXZ`).

## Yang Sudah Dikerjakan (Iterasi Direct Widget Input)

- [x] **Widget Signature Bottom-Border Input (`widget_daily_todo.xml`):**
  - Menghapus tombol `+` dan tombol lainnya dari widget; header hanya menampilkan tanggal hari ini (`Lora` Medium di API 26+).
  - Tepat di bawah tanggal selalu tampil input bergaya signature aplikasi: placeholder `"What needs to be done?"` dengan garis bawah `1.5dp` saja (tanpa card/kotak), diikuti daftar todo aktif (`1–6` baris sesuai tinggi widget) dan footer `+N more` bila antrean melebihi ruang.
- [x] **Input Todo Langsung Tanpa Membuka Aplikasi (`WidgetQuickCaptureActivity.kt`):**
  - Tap baris input `"What needs to be done?"` di widget membuka overlay transparan native (`Theme.App.WidgetQuickCapture`, `taskAffinity=""`, `excludeFromRecents="true"`, `noHistory="true"`) di atas launcher tanpa membuka `MainActivity`.
  - **Baris Selektor Urgency & Deadline di Atas Input:**
    - Tepat di atas garis input tampil tombol **Urgency** (`● Normal` -> `● High` -> `● Urgent`, *cycle tap* dengan *haptic tick* tanpa menutup keyboard) dan **Deadline** (`No deadline` dengan ikon kalender -> membuka bar preset inline **`Today`**, **`Tomorrow`**, **`Pick date & time`** via `DatePickerDialog` + `TimePickerDialog`, serta **`Clear`**).
    - Baris input dilengkapi garis bawah `1.5dp` (`inputBorderFocus`) dan tombol teks `Add` opsional di sisi kanan yang aktif saat teks tidak kosong.
  - Mengikuti seluruh 6 palet tema aktif (`Peach`/`Mint` × `System`/`Light`/`Dark`), langsung memunculkan keyboard, dan menempel rapi di atas IME pada Android edge-to-edge.
  - Menekan `Done`/`Enter` pada keyboard atau tombol `Add` langsung menyimpan todo beserta metadata `urgency` dan `dueAt` ke posisi paling atas daftar aktif di `WidgetStorage`, memperbarui widget seketika, memberi tahu JS bila aktif, dan menutup overlay kembali ke Home Screen. Tap area gelap di luar kartu menutup overlay tanpa menyimpan.
- [x] **Pemisahan Aksi Navigasi:**
  - Tap **input garis bawah** → buka `WidgetQuickCaptureActivity` (tetap di Home Screen).
  - Tap **checkbox lingkaran** pada todo → selesaikan todo langsung di widget (`DailyTodoWidgetProvider`).
  - Tap **tanggal**, **judul todo**, atau **`+N more`** → buka aplikasi utama (`MainActivity`).
- [x] **Sinkronisasi Idempoten Create & Complete (`todoRepository.createFromWidget`):**
  - Setiap todo baru dari widget membawa `todoId` UUID dan action `create` berurutan di `pending_actions_json`.
  - Jika pengguna menambah todo di widget lalu mencentangnya dari widget sebelum membuka aplikasi, `WidgetSyncController` merekonsiliasi `[create(todoId), complete(todoId)]` ke SQLite secara berurutan dan idempoten sehingga todo tetap masuk ke Completed Log Drawer dengan metadata dan urutan akurat.
- [x] **Expo Config Plugin:**
  - `plugins/withDailyTodoWidget.cjs` diperbarui agar `ensureQuickCaptureActivity` ikut mendaftarkan `.widget.WidgetQuickCaptureActivity` secara idempoten di `AndroidManifest.xml`.
- [x] **Perbaikan Keyboard & `EditTodoSheet` (Edge-to-Edge Android 16):**
  - **Root cause `EditTodoSheet` ketutup keyboard:** `@gorhom/bottom-sheet` v5 menonaktifkan translasi posisi keyboard (`heightWithinContainer = 0`) bila `android_keyboardInputMode="adjustResize"`, padahal `edgeToEdgeEnabled=true` di Android 16 membuat window root tidak mengecil saat IME muncul. Diubah ke `enableDynamicSizing`, `android_keyboardInputMode="adjustPan"`, `keyboardBehavior="interactive"`, `enableBlurKeyboardOnGesture`, `topInset={insets.top}`, dan `paddingBottom: spacing.xl + insets.bottom` (`EditTodoSheet`, `DeadlineSheet`, `ThemeSheet`).
  - **Root cause keyboard tetap terbuka saat tap/manage todo:** `DraggableFlatList` memakai `keyboardShouldPersistTaps="handled"` sehingga tap ke `TodoRow` tidak memburamkan `BottomBorderInput`. Ditambahkan `createKeyboardDismissRunner` (`src/utils/keyboardRunner.ts` + `src/utils/keyboard.ts`, dengan listener `keyboardDidHide` + fallback timeout 260ms) untuk menutup keyboard sebelum membuka `EditTodoSheet`/`DeadlineSheet`/`ThemeSheet`/drawer, serta `Keyboard.dismiss()` saat centang, swipe hapus (`onSwipeableWillOpen`), mulai drag (`onDragBegin`), scroll (`keyboardDismissMode="on-drag"`), dan tap ruang kosong daftar (`ListFooterComponent`).

## Keputusan Penyimpanan & Sinkronisasi (ADR)

1. **Mengapa `WidgetQuickCaptureActivity` transparan alih-alih `EditText` langsung di `RemoteViews`?**
   - Android `AppWidget` (`RemoteViews`) tidak mendukung `EditText` / input keyboard langsung di dalam permukaan launcher. Menggunakan translucent Activity ber-`taskAffinity=""` + `excludeFromRecents="true"` menjaga `MainActivity` tidak terpanggil ke depan dan memberikan pengalaman mengetik instan langsung di atas Home Screen.
2. **Media Sinkronisasi (`SharedPreferences` + Antrean Idempoten + Read-Only SQLite Bootstrap):**
   - `daily_todo_widget_store` menyimpan `snapshot_json` (`version: 1`) dan `pending_actions_json` berisi aksi `create` (`actionId`, `todoId`, `title`, `urgency`, `dueAt`, `createdAt`) serta `complete` (`actionId`, `todoId`, `completedAt`).
   - `WidgetStorage.applyPendingOverlay` menggabungkan `create` yang belum masuk SQLite ke urutan atas dan menyaring `complete` yang belum terkonfirmasi sehingga tidak pernah terjadi flicker saat app berjalan paralel.
   - `SqliteBootstrapReader.kt` tetap membaca `filesDir/SQLite/daily_todo.db` dalam mode `OPEN_READONLY` bila `snapshot_json` belum ada.

## File Dibuat / Dimodifikasi (Total Fase Widget)

### TypeScript, Store, Bridge, Plugin & Tests
- `src/types/widget.ts` (diubah — tambah `todoId` pada action `create`)
- `src/widget/widgetSerializer.ts` (diubah — validasi `todoId` pada action `create`)
- `src/widget/widgetSyncController.ts` (diubah — rekonsiliasi via `repository.createFromWidget`)
- `src/widget/nativeWidgetBridge.ts`
- `src/db/todoRepository.ts` (diubah — tambah `createFromWidget` dan `completeTodo`)
- `src/app/bootstrap.ts`
- `src/utils/keyboardRunner.ts` (baru — koordinator dismiss keyboard dengan fallback timeout)
- `src/utils/keyboard.ts` (baru)
- `src/components/BottomBorderInput.tsx` (diubah — `forwardRef` focus & dismiss keyboard sebelum `DeadlineSheet`)
- `src/components/EditTodoSheet.tsx` (diubah — `adjustPan`, `enableDynamicSizing`, safe-area inset, dismiss keyboard sebelum `DeadlineSheet`/save)
- `src/components/DeadlineSheet.tsx` (diubah — `enableDynamicSizing` & safe-area inset)
- `src/components/ThemeSheet.tsx` (diubah — `enableDynamicSizing` & safe-area inset)
- `src/components/TodoRow.tsx` (diubah — dismiss keyboard saat swipe hapus)
- `src/app/RootScreen.tsx` (diubah — dismiss keyboard saat edit, centang, hapus, drag, scroll, dan tap area kosong)
- `plugins/withDailyTodoWidget.cjs` (diubah — tambah `ensureQuickCaptureActivity`)
- `app.json`
- `tests/keyboard.test.mjs` (baru)
- `tests/todoRepository.test.mjs` (diubah)
- `tests/widgetSync.test.mjs` (diubah — tambah uji rekonsiliasi `create` ber-metadata `urgency` & `dueAt`)
- `docs/HANDOVER.md` (diubah)

### Native Android (Kotlin, Manifest & Resources)
- `android/app/src/main/java/com/dailytodo/app/widget/WidgetModels.kt` (diubah — sealed `PendingWidgetAction.Create` & `Complete`)
- `android/app/src/main/java/com/dailytodo/app/widget/WidgetStorage.kt` (diubah — `createTodoFromWidget` menerima `urgency` & `dueAt` opsional)
- `android/app/src/main/java/com/dailytodo/app/widget/WidgetThemePalette.kt` (diubah — tambah `bgSubtle`, `hairlineColor`, `urgencyNormalColor`, `urgencyHighColor`)
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoRemoteViewsBuilder.kt` (diubah — input bottom-border langsung & target ke `WidgetQuickCaptureActivity`)
- `android/app/src/main/java/com/dailytodo/app/widget/WidgetQuickCaptureActivity.kt` (diubah — selektor `Urgency` & `Deadline` di atas input + tombol `Add`)
- `android/app/src/main/java/com/dailytodo/app/widget/SqliteBootstrapReader.kt`
- `android/app/src/main/java/com/dailytodo/app/widget/WidgetDateFormatter.kt` (diubah — tambah `startOfToday`, `createEndOfDayDeadline`, `createCustomDeadline`)
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoWidgetUpdater.kt`
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoWidgetNotifier.kt`
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoWidgetProvider.kt`
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoWidgetModule.kt`
- `android/app/src/main/java/com/dailytodo/app/widget/DailyTodoWidgetPackage.kt`
- `android/app/src/main/AndroidManifest.xml` (diubah — daftarkan `WidgetQuickCaptureActivity`)
- `android/app/src/main/java/com/dailytodo/app/MainApplication.kt`
- `android/app/src/main/java/com/dailytodo/app/MainActivity.kt`
- `android/app/src/main/res/layout/widget_daily_todo.xml` (diubah)
- `android/app/src/main/res/layout/widget_todo_row.xml` (diubah)
- `android/app/src/main/res/layout/activity_widget_quick_capture.xml` (diubah — baris selektor `Urgency`/`Deadline` & preset di atas input)
- `android/app/src/main/res/layout/widget_daily_todo_preview.xml` (diubah)
- `android/app/src/main/res/drawable/widget_preview.xml` (diubah)
- `android/app/src/main/res/drawable/ic_widget_calendar.xml` (baru — ikon kalender `14dp`)
- `android/app/src/main/res/drawable/widget_input_border_*.xml` & `widget_input_border_focus_*.xml` (baru; menggantikan `widget_add_bg_*` & `ic_widget_plus_*`)
- `android/app/src/main/res/values/colors.xml`, `res/values-night/colors.xml` & `res/values/strings.xml` (diubah — tambah warna `urgency_normal` & string selektor widget)
- `android/app/src/main/res/values/styles.xml` (diubah — tambah `Theme.App.WidgetQuickCapture`)
- `android/app/src/main/res/xml/daily_todo_widget_info.xml` & `res/xml-v31/daily_todo_widget_info.xml` (diubah — `targetCellHeight="3"`, `minHeight="150dp"`)

## Verifikasi lokal iterasi widget

- **Typecheck:** PASS — `npx tsc --noEmit`, 0 error.
- **Unit Test:** PASS — `npm test`, **53/53** cases lulus (termasuk uji metadata widget di `tests/widgetSync.test.mjs`).
- **Android Release Build:** PASS — `JAVA_HOME=/usr/lib/jvm/java-17-openjdk ./android/gradlew -p android assembleRelease --offline`, `BUILD SUCCESSFUL` in 3m 38s (`lintVitalRelease` & `packageRelease` lulus).
- **APK Release Output:** `android/app/build/outputs/apk/release/app-release.apk`, **97,563,333 bytes**, SHA-256 `1e78091a03a92257819c3f01986e751fa8d211d32fd313f2fe5453bd528cafc4`.

## Langkah Pengujian Perangkat Berikutnya

1. Install update APK tanpa menghapus data pengguna:
   - `adb install -r android/app/build/outputs/apk/release/app-release.apk`
2. Uji keyboard & manage todo di aplikasi:
   - Saat `BottomBorderInput` aktif/terfokus dengan keyboard terbuka, tap salah satu todo → keyboard harus tertutup dahulu lalu `EditTodoSheet` tampil utuh; tap input di `EditTodoSheet` → sheet naik bersih di atas keyboard dan tidak tertutupi IME.
   - Uji swipe hapus, centang, drag-reorder, scroll daftar, dan tap area kosong bawah daftar saat keyboard terbuka → keyboard langsung turun.
3. Verifikasi tampilan & alur widget direct input di Home Screen: tanggal + input `"What needs to be done?"` bergaris bawah saja tanpa tombol lain; tap input → overlay input cepat + keyboard muncul tanpa membuka aplikasi utama; ketik lalu `Done` → todo muncul teratas di widget.
4. Uji skenario **create lalu langsung complete dari widget saat aplikasi tertutup/force-stop**, lalu buka aplikasi untuk memastikan item tersinkron akurat ke Completed Log Drawer.

## Handover Penataan Home Screen (Samsung One UI DIY Home)

Penataan ulang layar utama perangkat (`Page 1` & `Page 2` selesai, `Page 3` & `Page 4` siap dilanjutkan saat perangkat tidak sedang dipakai) didokumentasikan terpisah di `docs/HOMESCREEN_HANDOVER.md`.

## UX & Visual Polish Pass — 2026-12-02

- Ditambahkan `placeholderPool.ts`, `emptyStateCopy.ts`, dan `groupCompletedByDate.ts` sebagai helper murni. App dan widget menampilkan contoh todo menurut jam lokal; app mengganti contoh hanya pada mount, foreground, dan submit sukses.
- Empty state app dan widget menampilkan copy editorial menurut jumlah tugas yang selesai hari ini. Snapshot widget kini membawa `completedTodayCount`; penyelesaian langsung dari widget memperbarui jumlah tersebut.
- Drawer Completed dikelompokkan per tanggal lokal, dilengkapi ringkasan, restore dengan haptic dan feedback singkat, swipe-to-delete dengan Undo 3 detik, serta Clear all dengan konfirmasi.
- Verifikasi lokal: `npx tsc --noEmit` lulus; `npm test` 56/56 lulus. Build Android release dan instalasi ADB dijalankan setelah perubahan.
- **Build/instalasi:** `ANDROID_HOME=/home/liand/Android/Sdk JAVA_HOME=/usr/lib/jvm/java-17-openjdk ./android/gradlew -p android assembleRelease --offline` berhasil (`BUILD SUCCESSFUL`); `adb install -r android/app/build/outputs/apk/release/app-release.apk` berhasil pada perangkat `RRCWB01YXXZ`.
- **Pemeriksaan visual perangkat:** screenshot app memperlihatkan placeholder pagi dan empty state `Quiet morning.` terbaca; screenshot widget menunjukkan copy yang sama terpusat tanpa terpotong; drawer memperlihatkan `0 done today · 8 total`, grup Yesterday/30 Nov/28 Nov/27 Nov, dan tanpa ikon sampah terbuka.
- **Batas verifikasi:** kondisi apresiasi sesudah menyelesaikan tugas hari ini, swipe-delete, restore, dan Clear all belum diuji langsung karena itu akan mengubah data todo asli di perangkat.

## Refined Royalty Copy & UX Pass — 2026-12-02

- Seluruh copy baru pada placeholder, empty state, toast, deadline tanpa jadwal, dan drawer memakai bahasa Inggris bergaya tenang. Drawer kini bernama **Accomplished** dengan ringkasan `concluded today · in archive`, pengelompokan tanggal, `Clear archive`, dan empty state `Nothing concluded as yet.`
- `placeholderPool.ts` memuat lima contoh per slot waktu lokal dan menghindari pengulangan beruntun. Input app kini membungkus contoh panjang ke dua baris dengan `submitBehavior="submit"`; tombol `Done` tetap menambahkan tugas. Widget dan overlay quick capture memakai contoh dalam slot yang sama.
- `emptyStateCopy.ts` memakai apresiasi singular/plural berdasarkan hitungan nyata. Widget mereset hitungan saat berganti hari dan subline apresiasi dibagi dua baris agar tidak tertutup dekorasi launcher.
- `UndoToast` dipindahkan ke atas drawer sehingga swipe-delete di arsip menampilkan `Entry removed.` dan aksi `Restore` selama 3 detik. Restore via checkbox menampilkan `Returned to your list.`
- **Verifikasi:** `npx tsc --noEmit` lulus, `npm test` 57/57 lulus. Build release ARM64 dengan `--no-daemon --max-workers=2` berhasil (`BUILD SUCCESSFUL in 1m 50s`), lalu `adb install -r` berhasil pada `RRCWB01YXXZ` tanpa uninstall atau reset data.
- **Perangkat:** tampilan Light dan Dark widget terbaca; placeholder panjang widget dan app membungkus tanpa terpotong. Satu entri sementara `UX_polish_check` dibuat dan disubmit lewat `Done`, diselesaikan, lalu menunjukkan apresiasi `1 matter concluded today` di app dan widget. Drawer menampilkan grup `Today` dan jumlah 9; restore via checkbox berhasil dengan toast. Entri yang sama diselesaikan lagi lalu dihapus melalui swipe; toast undo terlihat di atas drawer dan arsip kembali ke 8 entri asli.
- **Batas verifikasi:** setelah perbaikan akhir pemisah baris subline widget, kondisi A tidak difoto ulang karena perangkat sedang dipakai di aplikasi lain. Tombol `Restore` pada toast dan dialog `Clear archive` tidak ditekan selama uji perangkat; logika undo tercakup oleh unit test store. Preferensi sistem Dark telah dikembalikan ke Light.


## Larvis reversible task bridge — 6 December 2026

Added ReversibleTodoEngine, AndroidTodoUndoStore, TodoUndoCodec, TodoUndoProvider and UndoProcess. Public LarvisBridgeProvider retains caller authentication and forwards token operations to a same-UID, non-exported :larvis_undo process. MainApplication skips React Native startup/configuration there; the Expo plugin installs the provider and guards. This keeps the Android SQLite writer separate from Expo's SQLite library.

The existing schema remains v1. No migration or database replacement is used. Token metadata uses reserved app_prefs keys larvis.undo.*. Prepare captures exact task snapshots without mutating tasks; execute and Undo commit task/token atomically. Undo is conditional on the full after-image, so user edits and unrelated tasks are preserved. Pending/malformed widget queues, ambiguous targets, expired tokens and unsupported schema/journal fail closed. Provider token windows: preparation 30s, recovery 15s; Larvis UI offers Undo for only 5s. Expired metadata older than 24h is pruned during subsequent preparation. Confirmed legacy add/complete still uses WidgetStorage.

After committed reversible calls, the writer provides a local-only widget snapshot, removed from the response before it reaches Larvis/AI. Public provider refreshes widget state and signals JS. widgetSyncController now hydrates authoritative SQLite even with no pending actions.

Verification: native testDebugUnitTest + assembleDebug ARM64 pass (11 tests / 3 suites, zero failures/errors/skips); debug APK 69,851,118 bytes. npm run check passes (TypeScript + 61 JS tests). Larvis integration passes 256 JVM tests plus build. No ADB, install, user database access or real device QA. Native tests cover the engine and token codec; plugin/JS tests cover prebuild isolation and reconciliation. Actual Binder/private-process and cross-library SQLite behavior still requires device validation.

Full wire protocol and safety notes: ../larvis/docs/ECOSYSTEM_BRIDGE.md, Daily Todo reversible protocol v1 section. Both app updates are required for live reversible execution.


Release artifact verification for the Todo checkpoint: JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=/home/liand/Android/Sdk NODE_ENV=production ./gradlew --offline :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=2 succeeded (exit 0). The release includes the updated JS bundle and does not depend on Metro. Partner APK: android/app/build/outputs/apk/release/app-release.apk, 36,928,005 bytes, SHA-256 b3149a9014a6a78beab99a839509fbb98652740b5b0a27fbf205f3e73f80e99f. The merged release manifest confirms the internal provider is non-exported and uses :larvis_undo. APK has not been installed; device IPC/Undo/sync and data-content preservation remain pending.

## Widget Interaction Upgrade — 2026-12-14

- **Pemisahan Tap Zone Widget (`DailyTodoRemoteViewsBuilder.kt` & `widget_daily_todo.xml`):**
  - `widget_root`, `widget_date`, `widget_empty_state`, `widget_more_text`, serta `<FrameLayout android:id="@+id/widget_empty_bottom_spacer">` fleksibel (`height="0dp"`, `layout_weight="1"`) di bawah daftar todo kini mengarah ke `MainActivity`.
  - `widget_input_row` membuka `WidgetQuickCaptureActivity` dalam **Create Mode** (`ACTION_WIDGET_QUICK_CREATE`, `dailytodo://widget/quick-popup/create`, `mode="create"`).
  - `widget_row_check_target` tetap mengirim broadcast `ACTION_WIDGET_COMPLETE_TODO` untuk menyelesaikan tugas langsung di tempat tanpa membuka popup atau app.
  - `widget_row_body` kini membuka `WidgetQuickCaptureActivity` dalam **Edit Mode** (`ACTION_WIDGET_QUICK_EDIT`, `dailytodo://widget/quick-popup/edit/<todoId>`, `mode="edit"`, `todoId`).
- **Unified Quick Popup (`WidgetQuickCaptureActivity.kt`, `activity_widget_quick_capture.xml`, `WidgetQuickPopupRequest.kt`):**
  - Memakai ulang overlay transparan, scrim `#58161513`, 6 palet tema `WidgetThemePalette`, tipografi `DM Sans`, dan input *bottom-border* `1.5dp` dengan kontrol inline `Urgency` & `Deadline` tepat di bawah garis input.
  - **Create Mode:** Perilaku existing tidak berubah — input kosong dengan *time-aware placeholder*, tombol kanan `Add`, default `Normal` & `Unscheduled`.
  - **Edit Mode:** Membaca data terbaru via `WidgetStorage.readLatestActiveTodo` (`SqliteBootstrapReader.readActiveTodoById` `OPEN_READONLY | NO_LOCALIZED_COLLATORS` + overlay kronologis `pending_actions_json`). Jika item sudah terhapus/selesai, melakukan refresh snapshot bila idle lalu menutup popup aman tanpa crash. Pre-fill `title` (auto-focus + kursor di akhir), `urgency`, dan `dueAt` (dengan clamping tanggal `DatePickerDialog` untuk deadline overdue).
  - Menyediakan baris aksi edit: tombol kiri `Remove` (ikon `ic_widget_trash` berwarna `urgencyUrgent`, konfirmasi inline 1 langkah `Remove` -> `Confirm?` yang otomatis reset saat input/metadata diubah) dan tombol kanan `Save` (aktif saat judul tidak kosong; menyimpan perubahan lewat tombol `Save` atau `Done/Enter`, serta mengabaikan input kosong/spasi dengan halus). Tap scrim atau Android Back menutup popup tanpa menyimpan.
- **Sinkronisasi SQLite, Store & Larvis Bridge:**
  - `PendingWidgetAction` diperluas dengan `Update` (`update`) dan `Delete` (`delete`) di `WidgetModels.kt`, `WidgetStorage.kt`, `src/types/widget.ts`, dan `src/widget/widgetSerializer.ts`, termasuk fungsi murni `WidgetStorage.applyPendingOverlay` dan `WidgetStorage.resolveActiveTodoWithPending`.
  - `SqliteTodoRepository` menambahkan `updateFromWidget` dan `deleteFromWidget` non-throwing yang dipanggil `createWidgetSyncController` saat `start()`, event live `DailyTodoWidgetPendingActions`, dan resume `AppState === 'active'` (`reconcileFromWidget()` + `store.getState().hydrate()`), serta melengkapi `LarvisBridgeProvider.loadMergedTodos`.
- **File Ditambah / Dimodifikasi:**
  - Ditambah: `android/app/src/main/java/com/dailytodo/app/widget/WidgetQuickPopupRequest.kt`, `android/app/src/main/res/drawable/ic_widget_trash.xml`, `android/app/src/test/java/com/dailytodo/app/WidgetQuickPopupRequestTest.kt`, `android/app/src/test/java/com/dailytodo/app/WidgetModelsAndOverlayTest.kt`.
  - Dimodifikasi: `WidgetModels.kt`, `SqliteBootstrapReader.kt`, `WidgetStorage.kt`, `WidgetThemePalette.kt`, `DailyTodoRemoteViewsBuilder.kt`, `WidgetQuickCaptureActivity.kt`, `LarvisBridgeProvider.kt`, `widget_daily_todo.xml`, `activity_widget_quick_capture.xml`, `strings.xml`, `src/types/widget.ts`, `src/widget/widgetSerializer.ts`, `src/db/todoRepository.ts`, `src/widget/widgetSyncController.ts`, `tests/todoRepository.test.mjs`, `tests/widgetSync.test.mjs`, `docs/DESIGN.md`, `docs/HANDOVER.md`.
- **Verifikasi Lokal & Build:**
  - `npm run check` (`tsc --noEmit` + `npm test`): **0 error**, **64/64** JS tests PASS.
  - Android JVM (`./gradlew :app:testDebugUnitTest :app:assembleDebug -PreactNativeArchitectures=arm64-v8a`): **20/20** tests across 5 suites PASS (`DailyTodoTimeParsingTest` 1, `ReversibleTodoEngineTest` 7, `TodoUndoCodecTest` 3, `WidgetModelsAndOverlayTest` 3, `WidgetQuickPopupRequestTest` 6; 0 failures/errors/skips); Debug APK `69,853,724 bytes`.
  - Android Release (`NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`): `BUILD SUCCESSFUL`; `android/app/build/outputs/apk/release/app-release.apk` (`36,949,101 bytes`, SHA-256 `71690a7e5eb92f40f0cb8db34c968d93599ec1e5b3873d44fab4271e3a1f3675`).
  - Catatan build: karena `~/.gradle/caches` dalam keadaan kosong sebelum sesi ini, build Gradle dijalankan online tanpa `--offline`.
- **Verifikasi Perangkat (`RRCWB01YXXZ`, Samsung SM-A346E):**
  - `adb -s RRCWB01YXXZ install -r android/app/build/outputs/apk/release/app-release.apk`: `Success` (zero data loss; ke-4 todo asli pengguna tetap utuh).
  - Pengujian langsung di Home Screen menggunakan item uji sementara `Widget_QA_Temp` -> `Widget_QA_Edited`:
    1. Tap ruang kosong di bawah baris todo pada widget -> membuka `MainActivity`.
    2. Tap quick-input bar -> membuka `WidgetQuickCaptureActivity` mode Create kosong (`Add`, `Normal`, `Unscheduled`); submit `Widget_QA_Temp` kembali ke Home Screen dan tampil di baris teratas widget.
    3. Tap teks `Widget_QA_Temp` di widget -> membuka `WidgetQuickCaptureActivity` mode Edit terisi otomatis (`Widget_QA_Temp`, `Normal`, `Unscheduled`, `Remove`, `Save`); ubah judul ke `Widget_QA_Edited` + urgency `High` lalu tap `Save` -> popup menutup kembali ke Home Screen, widget langsung menampilkan `Widget_QA_Edited` + titik `High`, dan membuka `MainActivity` lewat ruang kosong widget langsung menampilkan `Widget_QA_Edited` + titik `High` tanpa cache basi.
    4. Tap `Widget_QA_Edited` di widget -> tap `Remove` (berubah ke `Confirm?`) -> tap `Confirm?` -> item hilang dari widget dan `MainActivity`; ke-4 todo asli pengguna tetap utuh.
  - **Batas verifikasi perangkat:** Tap checkbox langsung di widget dan tap empty-state saat daftar kosong tidak dijalankan pada data asli agar arsip `Accomplished` serta daftar todo pengguna tetap bersih; pemisahan handler checkbox (`ACTION_WIDGET_COMPLETE_TODO`) dan empty-state (`openAppIntent`) terverifikasi di `DailyTodoRemoteViewsBuilder` dan unit test.

## Placeholder Pool & Bottom-Aligned Input Focus — 2026-12-14

- **Placeholder Pool Baru (`src/utils/placeholderPool.ts`, `WidgetEditorialCopy.kt`, `strings.xml`):**
  - Menghapus seluruh kata `"perhaps"` dari daftar sugesti input di keempat slot waktu (`morning`, `midday`, `afternoon`, `night`) dan menggantinya dengan 20 kalimat tugas yang lebih beragam dan unik, diselaraskan identik antara JS dan native Android.
- **Perataan Bawah Fokus Input 2 Baris (`BottomBorderInput.tsx`, `activity_widget_quick_capture.xml`, `WidgetQuickCaptureActivity.kt`):**
  - `BottomBorderInput`: `inputRow` memakai `alignItems: 'flex-end'`, `input` memakai `textAlignVertical: 'bottom'`, dan tombol `Add` rata bawah (`alignSelf: 'flex-end'`, `paddingBottom: spacing.md + 2`) agar kursor dan aksi `Add` tetap menempel di baris terbawah saat teks/placeholder membungkus ke 2 baris.
  - `WidgetQuickCaptureActivity`: `quick_capture_input` memakai `gravity="bottom|start"`, `textMultiLine`, `maxLines="3"` dengan `setRawInputType(...)` agar tombol `Done` pada IME tetap muncul, dan `quick_capture_add_btn` diratakan ke bawah (`gravity="bottom|center_horizontal"`).
- **Verifikasi & Install:**
  - `npm run check` (`tsc --noEmit` + `npm test`): **0 error**, **65/65** JS tests PASS.
  - Android JVM (`./gradlew :app:testDebugUnitTest --offline`): **21/21** tests di 5 suite PASS (`0` failure/error/skip).
  - Android Release (`NODE_ENV=production ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --offline`): `BUILD SUCCESSFUL`; `android/app/build/outputs/apk/release/app-release.apk` (`36,949,357 bytes`, SHA-256 `b3989a44233288f7e49c782ebbe98b8534057f09e95164e3d8fb5baa0d681b69`).
  - `adb -s RRCWB01YXXZ install -r ...app-release.apk`: `Success` tanpa menghapus data; pemeriksaan visual pada widget, `WidgetQuickCaptureActivity`, dan `MainActivity` mengonfirmasi placeholder baru tampil tanpa `"perhaps"`, tombol `Add` rata bawah, dan keyboard tetap menampilkan `Done`.

## Escalating Deadline Reminders & Urgent Full-Screen Popup — 2026-12-20

- **Arsitektur & Penjadwalan (`android/app/src/main/java/com/dailytodo/app/reminder/`):**
  - `DeadlineReminderPlanner.kt` + `DeadlineReminderStorage.kt`: Menjadwalkan otomatis hingga 5 pengingat bertingkat untuk setiap todo aktif bertenggat — **`1 hari` (`1440m`), `3 jam` (`180m`), `1 jam` (`60m`), `10 menit` (`10m`), dan `Tepat Tenggat` (`0m`)** — tanpa menambah paket NPM maupun mengubah skema `daily_todo.db` (preferensi dan `scheduled_keys`/`fired_keys` disimpan di `SharedPreferences` `daily_todo_reminder_store`).
  - Jika izin alarm presisi tersedia, `DeadlineReminderScheduler.kt` memakai `AlarmManager.setAlarmClock` untuk popup mendesak dan `setExactAndAllowWhileIdle` untuk pengingat lainnya. Tanpa izin tersebut, `setAndAllowWhileIdle` dapat menghasilkan pengingat yang terlambat.
  - `DeadlineReminderReceiver.kt`: Memverifikasi ulang apakah todo masih aktif sebelum tampil (otomatis batal jika sudah selesai/dihapus), menyediakan tombol aksi langsung di notifikasi (**`Selesai`** & **`Tunda 15 mnt`**), dan melakukan re-sync saat `BOOT_COMPLETED`, `LOCKED_BOOT_COMPLETED`, `MY_PACKAGE_REPLACED`, `TIME_SET`, `TIMEZONE_CHANGED`, serta `SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED`.
  - `DeadlineAlertActivity.kt` + `activity_deadline_alert.xml`: Popup full-screen bergaya alarm/amber-alert (`USE_FULL_SCREEN_INTENT`, `showWhenLocked`, `turnScreenOn`) untuk `10m` & `Tepat Tenggat` dengan suara dan getar dari kanal notifikasi Android 8+ (simulasi memakai alarm lokal maksimal 20 detik) serta tombol **`✓ Selesai`**, **`Tunda 15 mnt`**, dan **`Tutup`**.
- **Sinkronisasi Otomatis App, Widget & Larvis (`DailyTodoWidgetUpdater.kt`, `MainApplication.kt`, `DailyTodoWidgetModule.kt`):**
  - `DailyTodoWidgetUpdater.updateAllWidgets` dan `MainApplication.onCreate` (setelah guard `UndoProcess.isIsolatedWriter`) otomatis memanggil `DeadlineReminderScheduler.syncAll` sehingga todo baru/editan dari React Native, Widget Quick Capture, maupun `LarvisBridgeProvider` langsung tersinkron ke alarm pengingat.
- **UI Pengaturan Pengingat (`src/components/ReminderSheet.tsx`, `src/app/RootScreen.tsx`, `src/widget/nativeWidgetBridge.ts`, `src/types/widget.ts`):**
  - Menambahkan tombol ikon **`Bell`** di bilah atas `RootScreen` (dengan indikator titik oranye jika izin notifikasi/exact alarm belum aktif) yang membuka bottom sheet **`Reminders`**: toggle master, pilihan chip milestone (`1d`, `3h`, `1h`, `10m`, `Due`), toggle **Urgent full-screen popup**, kartu izin 1-ketuk (Notifications, Exact alarms, Full-screen urgent popup), serta tombol **`Test urgent popup`**.
- **Verifikasi build awal sebelum perubahan logo dan jadwal**
  - `npm run check` (`tsc --noEmit` + `npm test`): **0 error**, **65/65** JS tests PASS.
  - Android Kotlin JVM (`./gradlew :app:testReleaseUnitTest`): **25/25** tests di **6** suite PASS (`DeadlineReminderPlannerTest` 4 tests; `0` failures/errors/skips).
  - Android Release (`./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a`): `BUILD SUCCESSFUL`; `android/app/build/outputs/apk/release/app-release.apk` (`36,985,361` bytes / `35.27 MiB`).
  - `adb install -r .../app-release.apk` ke `SM_A346E` (`RRCWB01YXXZ`) → **`Success`** (tanpa hapus data lama).
  - `codebase-memory-mcp` di-index ulang (`home-liand-CodeWorkspace-mobile-todolist`, `171` file, `1.469` node, `4.290` edge).

### Migrasi dan sumber suara

- `DeadlineReminderPlanner.parseSettings` membaca pilihan lama `30` sebagai `10` dan menghapus duplikat. Contohnya, `[60, 30, 10]` menjadi `[60, 10]` dan `[0]` tetap `[0]`. Saat paket diperbarui, `syncAll` membatalkan alarm lama sebelum menjadwalkan ulang tugas aktif.
- **Test urgent popup** langsung membuka `DeadlineAlertActivity` tanpa mengirim notifikasi tambahan. Pada Android 8 ke atas, kanal notifikasi tetap menangani suara dan getaran alarm terjadwal. Aktivitas hanya memutar alarm lokal untuk simulasi atau perangkat sebelum Android 8.

### Verifikasi pembaruan · 20 Desember 2026

- `npm run check` lulus dengan 65 tes. `:app:testDebugUnitTest` lulus dengan 26 tes, termasuk 5 tes `DeadlineReminderPlannerTest`. Build `:app:assembleRelease -PreactNativeArchitectures=arm64-v8a` berhasil.
- Di Galaxy A34, **Test urgent popup** menampilkan “10 MENIT LAGI TENGGAT!”. Pemeriksaan `dumpsys audio` menunjukkan 0 pemutar alarm sebelum tes, 1 selama simulasi, dan 0 sesudah **Tutup**.
- Pengujian perangkat berikutnya perlu memeriksa alarm terjadwal saat layar terkunci. Buat tugas bertenggat 15 menit lagi, aktifkan `10m` dan `Due`, lalu periksa suara dan popup setelah 5 menit serta tepat saat tenggat. Tutup peringatan pertama tanpa menunda atau menyelesaikan tugas.
