// ====== KONFIGURASI SUPABASE ======
// Ini kunci "publishable" (aman untuk publik) selama RLS aktif.
const SUPABASE_URL = "https://ndkrniorytrjexnyvynd.supabase.co";
const SUPABASE_KEY = "sb_publishable_bqAC_LBMHuTm3mKgF7THAw_W7kz7JGu";
const TABEL = "log_keamanan";
const JUMLAH_DATA = 30;
const INTERVAL_MS = 2000;
const BATAS_SUARA = 300;
const BATAS_OFFLINE_DETIK = 20; // ESP32 kirim tiap 1-5 detik

const $ = (id) => document.getElementById(id);

async function ambilData() {
  const url = `${SUPABASE_URL}/rest/v1/${TABEL}?select=*&order=created_at.desc&limit=${JUMLAH_DATA}`;
  const res = await fetch(url, { headers: { apikey: SUPABASE_KEY } });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function jam(iso) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour12: false });
}

function tampilkan(data) {
  if (!data.length) {
    $("statusTeks").textContent = "Belum ada data";
    $("statusWaktu").textContent = "Nyalakan ESP32 dan tunggu 30 detik kalibrasi PIR";
    return;
  }
  const terbaru = data[0];
  const umur = (Date.now() - new Date(terbaru.created_at)) / 1000;
  const offline = umur > BATAS_OFFLINE_DETIK;

  const kotak = $("status");
  kotak.className = "status " + terbaru.status.toLowerCase();
  $("statusTeks").textContent = terbaru.status;
  $("statusWaktu").textContent = offline
    ? `Alat tidak mengirim data sejak ${jam(terbaru.created_at)}`
    : `Diperbarui ${jam(terbaru.created_at)}`;

  $("vGerak").textContent = terbaru.gerakan_terdeteksi ? "Terdeteksi" : "Tidak ada";
  $("vAmp").textContent = terbaru.amplitudo_suara;
  $("vBuzzer").textContent = terbaru.alarm_aktif ? "Berbunyi" : "Mati";
  $("vJumlah").textContent = data.filter((d) => d.alarm_aktif).length;

  const chip = $("koneksi");
  chip.textContent = offline ? "Alat offline" : "Alat online";
  chip.className = "pill " + (offline ? "off" : "on");

  // Tabel
  const tbody = $("tabel");
  tbody.textContent = "";
  data.forEach((d) => {
    const tr = document.createElement("tr");
    [jam(d.created_at), d.nilai_pir, d.amplitudo_suara,
     d.gerakan_terdeteksi ? "Ya" : "Tidak", d.suara_terdeteksi ? "Ya" : "Tidak", d.status
    ].forEach((v, i) => {
      const td = document.createElement("td");
      td.textContent = v;
      if (i === 5) td.className = "s-" + d.status;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  gambarGrafik([...data].reverse());
}

function gambarGrafik(data) {
  const c = $("grafik"), g = c.getContext("2d");
  const W = c.width, H = c.height, P = 30;
  const css = getComputedStyle(document.documentElement);
  g.clearRect(0, 0, W, H);
  const maks = Math.max(600, ...data.map((d) => d.amplitudo_suara));
  const y = (v) => H - P - (v / maks) * (H - 2 * P);
  const x = (i) => P + (i / Math.max(1, data.length - 1)) * (W - 2 * P);

  // garis batas alarm
  g.strokeStyle = css.getPropertyValue("--bahaya"); g.setLineDash([6, 4]); g.lineWidth = 1;
  g.beginPath(); g.moveTo(P, y(BATAS_SUARA)); g.lineTo(W - P, y(BATAS_SUARA)); g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#000"; g.font = "600 14px Poppins, sans-serif";
  g.fillText("batas " + BATAS_SUARA, P + 4, y(BATAS_SUARA) - 6);

  // garis data
  g.strokeStyle = css.getPropertyValue("--biru"); g.lineWidth = 3.5;
  g.beginPath();
  data.forEach((d, i) => (i ? g.lineTo(x(i), y(d.amplitudo_suara)) : g.moveTo(x(i), y(d.amplitudo_suara))));
  g.stroke();

  // titik alarm
  g.fillStyle = css.getPropertyValue("--kuning"); g.strokeStyle = "#000"; g.lineWidth = 2.5;
  data.forEach((d, i) => { if (d.alarm_aktif) { g.beginPath(); g.arc(x(i), y(d.amplitudo_suara), 6, 0, 7); g.fill(); g.stroke(); } });
}

async function perbarui() {
  try {
    tampilkan(await ambilData());
  } catch (e) {
    const chip = $("koneksi");
    chip.textContent = "Gagal memuat";
    chip.className = "pill off";
    $("statusWaktu").textContent = "Periksa internet atau kebijakan RLS Supabase (" + e.message + ")";
  }
}

perbarui();
setInterval(perbarui, INTERVAL_MS);
