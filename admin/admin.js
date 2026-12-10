"use strict";

const el = id => document.getElementById(id);
const vaultStorage = "senyum-ibu-admin-v1";
const correct = [1, 0, 2, 3, 1, 0, 2, 3, 0, 1];
let vault = read(vaultStorage, null);
let restore;
let key;
let rows = new Map();
let codes = new Map();

function read(name, fallback) {
  try {
    return JSON.parse(window.localStorage.getItem(name)) ?? fallback;
  } catch {
    return fallback;
  }
}

function persist(name, value) {
  try {
    window.localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function rowsStorage() {
  return vaultStorage + ":responses:" + vault.modulus;
}

function lockPanel() {
  key = null;
  rows = new Map();
  codes = new Map();
  el("dashboard").hidden = true;
  el("access").hidden = false;
  el("qr-output").hidden = true;
  el("participant-link").value = "";
  el("download-qr").removeAttribute("href");
  el("response-code").value = "";
  el("response-status").textContent = "";
  el("backup-status").textContent = "";
  el("results").replaceChildren();
  const existing = Boolean(restore || vault);
  el("access-title").textContent = existing ? "Buka panel admin" : "Buat akses admin";
  el("access-submit").textContent = existing ? "Buka panel" : "Buat akses";
  el("password").minLength = existing ? 0 : 12;
}

function grade(answers) {
  return answers.reduce((score, answer, index) => score + Number(answer === correct[index]), 0);
}

function completeAnswers(values) {
  return Array.isArray(values) && values.length === correct.length &&
    values.every(choice => Number.isInteger(choice) && choice >= 0 && choice < 4);
}

async function parseRecord(code, openedKey) {
  if (code.length > 5000) throw new Error("Kode terlalu panjang.");
  const [prefix, sealedRegistration, sealedAnswers, extra] = code.split(":");
  if (prefix !== "SI1" || !sealedRegistration || !sealedAnswers || extra !== undefined) {
    throw new Error("Format kode tidak valid.");
  }
  const registration = await RecordCrypto.decrypt(sealedRegistration, openedKey);
  const answers = await RecordCrypto.decrypt(sealedAnswers, openedKey);
  if (!/^[a-f0-9]{12}$/.test(registration.code) || registration.code !== answers.code ||
      typeof registration.name !== "string" || !registration.name.trim() || registration.name.length > 100 ||
      !Number.isInteger(registration.weeks) || registration.weeks < 1 || registration.weeks > 45 ||
      !completeAnswers(answers.pre) || !completeAnswers(answers.post) ||
      !Number.isFinite(Date.parse(answers.completedAt))) {
    throw new Error("Isi kode tidak valid.");
  }
  return {
    ...registration,
    pre: grade(answers.pre),
    post: grade(answers.post),
    preItems: answers.pre.map((choice, index) => Number(choice === correct[index])),
    postItems: answers.post.map((choice, index) => Number(choice === correct[index])),
    completedAt: new Date(answers.completedAt).toISOString(),
  };
}

function updateTable() {
  const table = el("results");
  table.replaceChildren();
  for (const record of rows.values()) {
    const row = document.createElement("tr");
    for (const value of [record.code, record.name, record.weeks + " minggu", record.pre + "/10", record.post + "/10", record.post - record.pre]) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    table.append(row);
  }
  el("row-count").textContent = rows.size + " respons";
  el("download-results").disabled = rows.size === 0;
}

el("restore-file").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 3000000) throw new Error("Cadangan terlalu besar.");
    const candidate = JSON.parse(await file.text());
    if (!candidate.vault || candidate.vault.version !== 1 || !RecordCrypto.keyPattern.test(candidate.vault.modulus) ||
        !Array.isArray(candidate.responses) || !candidate.responses.every(code => typeof code === "string")) {
      throw new Error("Cadangan tidak valid.");
    }
    restore = candidate;
    lockPanel();
    el("access-status").textContent = "Cadangan terbaca. Masukkan kata sandi untuk membukanya.";
  } catch {
    el("access-status").textContent = "File ini bukan cadangan admin Senyum Ibu yang valid.";
  } finally {
    event.target.value = "";
  }
});

el("access-form").addEventListener("submit", async event => {
  event.preventDefault();
  el("access-submit").disabled = true;
  el("restore-file").disabled = true;
  el("access-status").textContent = "";
  const password = el("password").value;
  try {
    const saved = restore?.vault || vault;
    if (saved) {
      key = await RecordCrypto.openVault(saved, password);
      vault = saved;
    } else {
      const created = await RecordCrypto.createVault(password);
      key = created.privateKey;
      vault = created.vault;
    }
    const stored = read(rowsStorage(), []);
    const localCodes = Array.isArray(stored) ? stored : [];
    const backups = restore?.responses || [];
    for (const code of new Set([...localCodes, ...backups])) {
      try {
        const result = await parseRecord(code, key);
        codes.set(result.code, code);
        rows.set(result.code, result);
      } catch {
        // A corrupt item does not prevent the other responses from being opened.
      }
    }
    restore = null;
    const savedVault = persist(vaultStorage, vault);
    const savedRows = persist(rowsStorage(), [...codes.values()]);
    el("backup-status").textContent = savedVault && savedRows
      ? "Simpan cadangan terenkripsi untuk membuka respons pada perangkat lain."
      : "Browser tidak dapat menyimpan panel. Unduh cadangan sebelum menutup halaman.";
    updateTable();
    el("access").hidden = true;
    el("dashboard").hidden = false;
  } catch {
    key = null;
    el("access-status").textContent = "Panel belum bisa dibuka. Periksa kata sandi atau file cadangan.";
  } finally {
    el("password").value = "";
    el("access-submit").disabled = false;
    el("restore-file").disabled = false;
  }
});

el("lock").addEventListener("click", () => {
  lockPanel();
  el("access-status").textContent = "";
  el("password").focus();
});

el("qr-form").addEventListener("submit", event => {
  event.preventDefault();
  if (!key) return;
  el("qr-output").hidden = true;
  el("qr-status").textContent = "";
  el("copy-link-status").textContent = "";
  try {
    const url = new URL(el("site-url").value);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((url.protocol !== "https:" && !(loopback && url.protocol === "http:")) || url.username || url.password) {
      throw new Error("Gunakan alamat website HTTPS.");
    }
    url.searchParams.set("admin", vault.modulus);
    url.hash = "daftar";
    if (url.href.length > 650) throw new Error("Alamat website terlalu panjang.");
    const code = qrcode(0, "M");
    code.addData(url.href);
    code.make();
    const count = code.getModuleCount();
    const scale = 10;
    const canvas = el("qr");
    canvas.width = canvas.height = (count + 8) * scale;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#000";
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (code.isDark(row, col)) context.fillRect((col + 4) * scale, (row + 4) * scale, scale, scale);
      }
    }
    el("participant-link").value = url.href;
    el("download-qr").href = canvas.toDataURL("image/png");
    el("qr-output").hidden = false;
  } catch (error) {
    el("qr-status").textContent = error.message || "QR belum dapat dibuat.";
  }
});

el("copy-link").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(el("participant-link").value);
    el("copy-link-status").textContent = "Tautan sudah disalin.";
  } catch {
    el("participant-link").select();
    el("copy-link-status").textContent = "Tautan dipilih. Gunakan fungsi salin di perangkat.";
  }
});

el("response-form").addEventListener("submit", async event => {
  event.preventDefault();
  const openedKey = key;
  if (!openedKey) return;
  el("import-response").disabled = true;
  el("lock").disabled = true;
  el("response-status").textContent = "";
  let accepted = 0;
  let duplicates = 0;
  let rejected = 0;
  const failed = [];
  try {
    for (const code of el("response-code").value.trim().split(/\s+/).filter(Boolean)) {
      try {
        const result = await parseRecord(code, openedKey);
        if (codes.has(result.code)) {
          duplicates++;
          continue;
        }
        codes.set(result.code, code);
        rows.set(result.code, result);
        accepted++;
      } catch {
        failed.push(code);
        rejected++;
      }
    }
    const saved = persist(rowsStorage(), [...codes.values()]);
    updateTable();
    el("response-code").value = failed.join("\n");
    el("response-status").textContent = accepted + " hasil diterima · " + duplicates +
      " sudah tercatat · " + rejected + " tidak dapat dibuka dengan akses ini." +
      (saved ? "" : " Unduh cadangan sebelum menutup panel.");
  } finally {
    el("import-response").disabled = false;
    el("lock").disabled = false;
  }
});

function download(contents, type, filename) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

el("backup").addEventListener("click", () => {
  if (key) download(JSON.stringify({ vault, responses: [...codes.values()] }), "application/json", "Cadangan-Admin-Senyum-Ibu.json");
});

function category(score) {
  if (score >= 8) return "Baik";
  return score >= 6 ? "Cukup" : "Kurang";
}

function csvCell(value) {
  let text = String(value);
  if (typeof value === "string" && /^[\s\p{Cf}]*[=+@-]/u.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

el("download-results").addEventListener("click", () => {
  if (!key || !rows.size) return;
  const columns = correct.flatMap((_, index) => ["pre_soal_" + (index + 1), "post_soal_" + (index + 1)]);
  const table = [["kode_sesi", "nama", "usia_kandungan_minggu", "waktu_selesai", "skor_pretest",
    "skor_posttest", "selisih", "kategori_pretest", "kategori_posttest", ...columns]];
  for (const record of rows.values()) {
    table.push([record.code, record.name, record.weeks, record.completedAt, record.pre, record.post,
      record.post - record.pre, category(record.pre), category(record.post),
      ...record.preItems.flatMap((value, index) => [value, record.postItems[index]])]);
  }
  download("\uFEFF" + table.map(line => line.map(csvCell).join(",")).join("\r\n") + "\r\n",
    "text/csv;charset=utf-8", "Rekap-Admin-Senyum-Ibu.csv");
});

const privateContext = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
if (RecordCrypto.available() && privateContext) lockPanel();
else {
  el("unsupported").hidden = false;
  el("access").hidden = true;
}
