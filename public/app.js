"use strict";

const byId = (id) => document.getElementById(id);
const storageKey = "senyum-ibu-v1";
const materialIds = new Set(topics.map(({ id }) => id));
const total = questions.length;

function newSession() {
  const random = new Uint8Array(6);
  crypto.getRandomValues(random);
  return {
    code: Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join(""),
    pre: Array(total).fill(null),
    post: Array(total).fill(null),
    consented: false,
    preFinished: false,
    postFinished: false,
    readTopics: [],
    closingSeen: false,
    videoFinished: false,
    practiced: false,
    version: 2,
  };
}

function validAnswers(answers) {
  return Array.isArray(answers) && answers.length === total && answers.every(
    (answer, index) => answer === null || (Number.isInteger(answer) && answer >= 0 && answer < questions[index].options.length)
  );
}

function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && /^[a-f0-9]{12}$/.test(saved.code) && validAnswers(saved.pre) && validAnswers(saved.post)) {
      const preFinished = saved.preFinished === true && !saved.pre.includes(null);
      const postFinished = preFinished && saved.postFinished === true && !saved.post.includes(null);
      const version = saved.version === 2 || !saved.pre.some(answer => answer !== null) ? 2 : 1;
      return {
        code: saved.code, pre: saved.pre, post: saved.post, preFinished, postFinished, version,
        consented: saved.consented === true,
        closingSeen: preFinished && (saved.closingSeen === true || postFinished),
        readTopics: Array.isArray(saved.readTopics) ? [...new Set(saved.readTopics.filter((id) => materialIds.has(id)))] : [],
        videoFinished: saved.videoFinished === true,
        practiced: saved.practiced === true,
      };
    }
  } catch {
    // The current visit still works when browser storage is unavailable.
  }
  return newSession();
}

let session = loadSession();
let storageAvailable = true;
let stage = "pre";
let position = 0;

function saveSession() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    storageAvailable = false;
  }
}

function completedMaterial() {
  return session.preFinished && topicsFinished() && session.closingSeen && session.videoFinished && session.practiced;
}

function storageLabel() {
  const note = document.querySelector(".storage-note");
  note.textContent = storageAvailable
    ? "Jawaban disimpan di browser ini dan dapat diunduh setelah posttest."
    : "Browser ini tidak dapat menyimpan jawaban. Tetap buka halaman hingga Ibu mengunduh hasil.";
}

const educationRoutes = new Set(["materi", "penutup", "video"]);

function topicsFinished() {
  return session.readTopics.length === topics.length;
}

function nextRoute() {
  if (session.postFinished) return "hasil";
  if (!session.preFinished) return "pretest";
  if (!topicsFinished()) return "materi";
  if (!session.closingSeen) return "penutup";
  return completedMaterial() ? "posttest" : "video";
}

function accessibleRoute(route) {
  if (route === "pretest") return nextRoute();
  if (educationRoutes.has(route)) {
    if (!session.preFinished) return "pretest";
    if (!topicsFinished()) return "materi";
    if (route === "video" && !session.closingSeen) return "penutup";
  }
  if (route === "posttest" && (!completedMaterial() || session.postFinished)) return nextRoute();
  if (route === "hasil" && !session.postFinished) return nextRoute();
  return route;
}

function updateProgress() {
  const ready = completedMaterial();
  const route = nextRoute();
  const labels = {
    pretest: session.pre.some(answer => answer !== null) ? "Lanjutkan Pretest" : "Mulai Pretest",
    materi: "Lanjut ke Materi",
    penutup: "Lanjut ke Penutup",
    video: "Lanjut ke Video dan Latihan",
    posttest: "Mulai Posttest",
    hasil: "Lihat Hasil",
  };
  byId("start").querySelector("span").textContent = labels[route];
  byId("pre-link").textContent = session.preFinished ? "Lanjutkan kegiatan" : "Buka pretest";
  byId("post-link").disabled = !ready && !session.postFinished;
  byId("post-link").textContent = session.postFinished ? "Lihat hasil" : ready ? "Buka posttest" : "Posttest terkunci";
  byId("open-closing").disabled = !topicsFinished();
  byId("lesson-post").disabled = !ready && !session.postFinished;
  byId("lesson-post").firstChild.textContent = session.postFinished ? "Lihat Hasil " : "Mulai Posttest ";
  byId("topic-status").textContent = `${session.readTopics.length} dari ${topics.length} topik sudah dibaca.`;
  byId("video-status").textContent = session.videoFinished ? "Materi video selesai." : "";
  byId("read-video").disabled = session.videoFinished;
  byId("lesson-status").textContent = ready
    ? "Semua bagian edukasi selesai. Ibu bisa mengikuti posttest."
    : "Selesaikan video atau transkrip dan latihan untuk membuka posttest.";
  if (session.practiced && !byId("practice-feedback").textContent) {
    byId("practice-feedback").textContent = "Latihan sudah selesai.";
  }
  for (const button of document.querySelectorAll("[data-topic]")) {
    const done = session.readTopics.includes(button.dataset.topic);
    button.textContent = done ? "Sudah dibaca" : "Tandai sudah dibaca";
    button.disabled = done;
  }
}

function show(view) {
  for (const id of ["home", "quiz", "result", "intervention"]) byId(id).hidden = id !== view;
}

function go(requested, { replace = false, focus = true } = {}) {
  const route = accessibleRoute(requested);
  const url = new URL(window.location.href);
  url.hash = route;
  if (url.href !== window.location.href) {
    if (replace) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
  }

  if (route !== "video") byId("education-video").pause();
  updateProgress();
  if (route === "pretest" || route === "posttest") {
    openQuiz(route === "pretest" ? "pre" : "post", focus);
  } else if (educationRoutes.has(route)) {
    const titles = {
      materi: "Kenali dan rawat gigi Ibu",
      penutup: "Penutup pembelajaran",
      video: "Video dan latihan interaktif",
    };
    byId("lesson-title").textContent = titles[route];
    for (const view of document.querySelectorAll("[data-lesson-view]")) {
      view.hidden = view.dataset.lessonView !== route;
    }
    for (const step of document.querySelectorAll("[data-lesson-step]")) {
      if (step.dataset.lessonStep === route) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    }
    show("intervention");
    window.scrollTo(0, 0);
    if (focus) byId("lesson-title").focus();
  } else if (route === "hasil") {
    showResult(focus);
  } else {
    show("home");
    if (route === "alur") byId("alur").scrollIntoView();
    else if (focus) window.scrollTo(0, 0);
  }
}

function openQuiz(nextStage, focus) {
  stage = nextStage;
  const firstMissing = session[stage].indexOf(null);
  position = firstMissing < 0 ? total - 1 : firstMissing;
  byId("quiz-stage").textContent = stage === "pre" ? "LANGKAH 1 · PRETEST" : "LANGKAH 3 · POSTTEST";
  byId("quiz-title").textContent = stage === "pre" ? "Pretest" : "Posttest";
  byId("consent").checked = session.consented;
  byId("answer-fieldset").disabled = stage === "pre" && !session.consented;
  show("quiz");
  renderQuestion();
  window.scrollTo(0, 0);
  if (focus) byId("quiz-title").focus();
}

function updateAnswerCount() {
  byId("answer-count").textContent = `${session[stage].filter((value) => value !== null).length} terjawab`;
}

function renderQuestion(focus = false) {
  const question = questions[position];
  byId("study-note").hidden = stage !== "pre" || (session.consented && position > 0);
  byId("question").textContent = question.prompt;
  byId("progress-text").textContent = `Soal ${position + 1} dari ${total}`;
  byId("quiz-progress").value = position + 1;
  byId("quiz-error").textContent = "";
  byId("prev").disabled = position === 0;
  const last = position === total - 1;
  byId("next").textContent = last ? (stage === "pre" ? "Selesai dan Buka Materi" : "Selesaikan Posttest") : "Selanjutnya";
  byId("choices").replaceChildren(...question.options.map((option, index) => {
    const wrapper = document.createElement("label");
    wrapper.className = "choice";
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = index;
    input.checked = session[stage][position] === index;
    const label = document.createElement("span");
    label.textContent = option;
    wrapper.append(input, label);
    return wrapper;
  }));
  updateAnswerCount();
  if (focus) byId("question").focus();
}

function score(answers) {
  return answers.reduce((points, answer, index) => points + Number(answer === questions[index].answer), 0);
}

function category(points) {
  const percent = points * 100 / total;
  if (percent >= 76) return "Baik";
  if (percent >= 56) return "Cukup";
  return "Kurang";
}

function resultCard(label, points) {
  const card = document.createElement("div");
  card.className = "score";
  const title = document.createElement("span");
  const value = document.createElement("strong");
  const level = document.createElement("span");
  title.textContent = label;
  value.textContent = `${points}/${total}`;
  level.textContent = `${points * 100 / total}% · ${category(points)}`;
  card.append(title, value, level);
  return card;
}

function showResult(focus) {
  const pre = score(session.pre);
  const post = score(session.post);
  const change = post - pre;
  const difference = change === 0
    ? "Skor Ibu sama dengan skor pretest."
    : `Skor Ibu ${change > 0 ? "naik" : "turun"} ${Math.abs(change)} poin dari pretest.`;
  byId("result-title").textContent = "Hasil Belajar Ibu";
  byId("result-intro").textContent = "Ibu telah menyelesaikan pretest, edukasi, dan posttest.";
  byId("scores").replaceChildren(resultCard("Pretest", pre), resultCard("Posttest", post));
  byId("score-change").textContent = difference;
  byId("session-code").textContent = "Kode sesi: " + session.code;
  storageLabel();
  show("result");
  window.scrollTo(0, 0);
  if (focus) byId("result-title").focus();
}

byId("consent").addEventListener("change", (event) => {
  session.consented = event.target.checked;
  byId("answer-fieldset").disabled = !session.consented;
  byId("quiz-error").textContent = "";
  saveSession();
});

byId("choices").addEventListener("change", (event) => {
  session[stage][position] = Number(event.target.value);
  saveSession();
  byId("quiz-error").textContent = "";
  updateAnswerCount();
});
byId("quiz-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (stage === "pre" && !session.consented) {
    byId("quiz-error").textContent = "Konfirmasikan kesediaan Ibu sebelum menjawab pretest.";
    byId("consent").focus();
    return;
  }
  if (session[stage][position] === null) {
    byId("quiz-error").textContent = "Pilih jawaban sebelum melanjutkan.";
    byId("choices").querySelector("input").focus();
    return;
  }
  if (position < total - 1) {
    position += 1;
    renderQuestion(true);
    return;
  }
  const missing = session[stage].indexOf(null);
  if (missing >= 0) {
    position = missing;
    renderQuestion(true);
    byId("quiz-error").textContent = "Lengkapi jawaban untuk semua pertanyaan.";
    return;
  }
  if (stage === "pre") session.preFinished = true;
  else session.postFinished = true;
  saveSession();
  go(stage === "pre" ? "materi" : "hasil", { replace: true });
});
byId("prev").addEventListener("click", () => {
  position -= 1;
  renderQuestion(true);
});

for (const topic of topics) {
  const detail = document.createElement("details");
  detail.className = "topic";
  const summary = document.createElement("summary");
  summary.innerHTML = `<span class="tile-icon ${topic.tone}"><i class="ti ti-${topic.icon}" aria-hidden="true"></i></span><span>${topic.title}</span><i class="ti ti-chevron-down" aria-hidden="true"></i>`;
  const points = document.createElement("ul");
  for (const point of topic.points) {
    const item = document.createElement("li");
    item.textContent = point;
    points.append(item);
  }
  const done = document.createElement("button");
  done.type = "button";
  done.className = "button outline";
  done.dataset.topic = topic.id;
  done.addEventListener("click", () => {
    if (!session.readTopics.includes(topic.id)) session.readTopics.push(topic.id);
    saveSession();
    updateProgress();
    summary.focus();
  });
  detail.append(summary);
  if (topic.image) {
    const figure = document.createElement("figure");
    const image = document.createElement("img");
    image.src = topic.image;
    image.loading = "lazy";
    image.width = 456;
    image.height = 473;
    image.alt = "Empat contoh gerakan sikat untuk sisi depan, samping, permukaan kunyah, dan sisi dalam gigi.";
    const caption = document.createElement("figcaption");
    caption.textContent = "Cara menyikat gigi · Gambar 2.2 dalam proposal, Kemenkes (2016).";
    figure.append(image, caption);
    detail.append(figure);
  }
  detail.append(points, done);
  byId("topics").append(detail);
}

for (const line of videoTranscript) {
  const paragraph = document.createElement("p");
  paragraph.textContent = line;
  byId("transcript-copy").append(paragraph);
}

function finishVideo() {
  session.videoFinished = true;
  saveSession();
  updateProgress();
}

byId("education-video").addEventListener("ended", finishVideo);
byId("read-video").addEventListener("click", finishVideo);
for (const button of document.querySelectorAll("[data-practice]")) {
  button.addEventListener("click", () => {
    const correct = button.dataset.practice === "rinse";
    for (const choice of document.querySelectorAll("[data-practice]")) choice.setAttribute("aria-pressed", String(choice === button));
    byId("practice-feedback").textContent = correct
      ? "Tepat. Berkumurlah dengan air dan tunggu sekitar satu jam sebelum menyikat gigi."
      : "Coba lagi. Berkumur dahulu membantu membilas asam dari mulut.";
    if (correct) {
      session.practiced = true;
      saveSession();
      updateProgress();
    }
  });
}

byId("start").addEventListener("click", () => go(nextRoute()));
byId("pre-link").addEventListener("click", () => go("pretest"));
for (const id of ["post-link", "lesson-post"]) {
  byId(id).addEventListener("click", () => go(session.postFinished ? "hasil" : "posttest"));
}
byId("open-closing").addEventListener("click", () => go("penutup"));
byId("open-video").addEventListener("click", () => {
  session.closingSeen = true;
  saveSession();
  go("video");
});
for (const button of document.querySelectorAll("[data-home]")) button.addEventListener("click", () => go(""));
for (const button of document.querySelectorAll("[data-route]")) {
  button.addEventListener("click", () => go(button.dataset.route));
}
for (const link of document.querySelectorAll("header a[href^='#'], #home a[href^='#']")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    go(link.getAttribute("href").slice(1));
  });
}
function followHash() {
  const requested = window.location.hash.slice(1);
  if (requested === "konten") return;
  go(requested, { replace: true, focus: Boolean(requested) });
}
window.addEventListener("hashchange", followHash);

byId("save-results").addEventListener("click", () => {
  const pre = score(session.pre);
  const post = score(session.post);
  const questionColumns = questions.flatMap((_, index) => [`pre_soal_${index + 1}`, `post_soal_${index + 1}`]);
  const itemScores = questions.flatMap(({ answer }, index) => [
    Number(session.pre[index] === answer), Number(session.post[index] === answer),
  ]);
  const rows = [
    ["kode_sesi", "skor_pretest", "skor_posttest", "selisih", "kategori_pretest", "kategori_posttest", ...questionColumns, "versi_alur"],
    [session.code, pre, post, post - pre, category(pre), category(post), ...itemScores, session.version],
  ];
  const blob = new Blob([rows.map((row) => row.join(",")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `senyum-ibu-${session.code}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
byId("reset-open").addEventListener("click", () => byId("reset-dialog").showModal());
byId("reset-dialog").addEventListener("close", () => {
  if (byId("reset-dialog").returnValue !== "reset") return;
  byId("reset-dialog").returnValue = "";
  session = newSession();
  saveSession();
  for (const detail of document.querySelectorAll("#intervention details")) detail.open = false;
  for (const choice of document.querySelectorAll("[data-practice]")) choice.setAttribute("aria-pressed", "false");
  byId("practice-feedback").textContent = "";
  byId("education-video").load();
  go("pretest", { replace: true });
});

let shareAddress = "";
const shareDialog = byId("share-dialog");
const shareInput = byId("share-url");

function validShareUrl(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Gunakan alamat situs HTTP atau HTTPS yang bisa dibuka peserta.");
  if (/^(localhost|.*\.localhost|0\.0\.0\.0|127(?:\.\d+){3}|\[::1\])$/i.test(url.hostname)) {
    throw new Error("Alamat lokal ini hanya terbuka di perangkat yang menjalankan situs. Masukkan alamat yang bisa dibuka dari ponsel peserta.");
  }
  return url.href;
}

function createQr() {
  byId("qr-output").hidden = true;
  byId("share-error").textContent = "";
  byId("copy-status").textContent = "";
  if (!shareInput.value.trim()) return;
  try {
    const pretestUrl = new URL(validShareUrl(shareInput.value.trim()));
    pretestUrl.hash = "pretest";
    shareAddress = pretestUrl.href;
    if (shareAddress.length > 900) throw new Error("Alamat terlalu panjang. Gunakan tautan situs yang lebih pendek.");
    const code = qrcode(0, "M");
    code.addData(shareAddress);
    code.make();
    const margin = 4;
    const scale = 10;
    const count = code.getModuleCount();
    const canvas = byId("qr-canvas");
    canvas.width = canvas.height = (count + margin * 2) * scale;
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#122a22";
    for (let row = 0; row < count; row += 1) {
      for (let column = 0; column < count; column += 1) {
        if (code.isDark(row, column)) context.fillRect((column + margin) * scale, (row + margin) * scale, scale, scale);
      }
    }
    byId("download-qr").href = canvas.toDataURL("image/png");
    byId("qr-output").hidden = false;
  } catch (error) {
    byId("share-error").textContent = error instanceof TypeError ? "Alamat situs belum valid." : (error.message || "QR Code belum bisa dibuat. Periksa alamat situs.");
  }
}

for (const button of document.querySelectorAll(".qr-open")) {
  button.addEventListener("click", () => {
    if (!shareInput.value) {
      const current = new URL(window.location.href);
      current.hash = "";
      current.search = "";
      try { shareInput.value = validShareUrl(current.href); } catch { /* Enter the participant URL manually. */ }
    }
    createQr();
    shareDialog.showModal();
    shareInput.focus();
  });
}

byId("share-form").addEventListener("submit", (event) => {
  event.preventDefault();
  createQr();
});
shareInput.addEventListener("input", () => {
  byId("qr-output").hidden = true;
  byId("share-error").textContent = "";
});
byId("copy-url").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareAddress);
    byId("copy-status").textContent = "Tautan sudah disalin.";
  } catch {
    shareInput.select();
    byId("copy-status").textContent = "Alamat dipilih. Gunakan fungsi salin di perangkat Ibu.";
  }
});

saveSession();
if (window.location.hash === "#konten") go("", { replace: true, focus: false });
else followHash();
