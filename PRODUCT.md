# Product

## Register
product

## Users
Pengurus Karang Taruna RT 10 (warga lokal, usia 17–35). Mereka mengorganisir lomba 17 Agustusan: mengelola data peserta, absensi, rundown, hadiah, dan bracket lomba. Akses aplikasi dari HP saat acara berlangsung (panitia berdiri di lapangan), bukan dari kantor. Tujuannya: input cepat, anti typo, state yang jelas (siapa yang sudah dicentang hadir, match mana yang siap dijalankan), dan rekap yang bisa diekspor ke PDF.

## Product Purpose
Tool internal untuk event organizer tingkat RT. Bukan publik — tidak perlu marketing copy, tidak perlu onboarding flow yang panjang. Sukses = panitia bisa menjalankan acara dari pagi sampai malam tanpa bingung state mana yang sedang aktif, dan bisa nyetak rekap juara 5 menit setelah acara selesai.

## Brand Personality
- **3 kata**: *praktis, guyub, ringan*
- *Praktis*: formnya sedikit, label jelas, feedback langsung
- *Guyub*: nuansa komunal, Indonesia, tidak kaku-korporat
- *Ringan*: tidak ada loading spinner yang dramatis, tidak ada animasi yang menunggu

## Anti-references
- Tampilan SaaS generik (kartu KPI 4 kolom identik + big number + gradient accent)
- Gradient blobs / mesh background / glassmorphism sebagai dekorasi
- Eyebrow uppercase tracked di atas setiap section ("ABOUT", "PROCESS", dll)
- Bordered card dengan `border-left: 4px solid` sebagai aksen warna
- Form pakai placeholder-only tanpa label
- Tombol biru gradient yang bersinar

## Design Principles
1. **State is loud, chrome is quiet.** Status lomba (draft / berjalan / selesai), toggle hadir, pemenang match — semua harus terbaca sekilas. Bingkai, padding, dan divider-nya yang kalem.
2. **One job per surface.** Tab Bracket Lomba: buat, jalankan, rekap. Tab Peserta: input, hapus, cari. Jangan campur.
3. **Mobile-first, bukan mobile-friendly.** Panitia pegang HP saat acara. Tap target ≥ 44px, tabel overflow-scroll di mobile, tidak ada interaksi yang butuh hover.
4. **Teks bekerja lebih keras dari warna.** Hierarchy lewat ukuran + berat font, bukan color tint di tiap baris.
5. **Komunitas, bukan korporat.** Bahasa Indonesia sehari-hari (pakai "panitia", "peserta", "hadiah", bukan "user" / "reward"). Hindari jargon SaaS.

## Accessibility & Inclusion
- Target kontras body text 4.5:1 minimum
- Semua interaksi (tap, klik) punya state visible: focus ring, hover, active, disabled
- Tap target minimum 40×40px di mobile
- Reduced motion: motion utama < 250ms; tidak ada animasi parallax / infinite
- HTML `lang="id"`
