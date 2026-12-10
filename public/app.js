"use strict";

const byId = (id) => document.getElementById(id);
const modulus = new URL(window.location.href).searchParams.get("admin") || "";
const registrationAvailable = RecordCrypto.available() && RecordCrypto.keyPattern.test(modulus);
const storageKey = registrationAvailable ? "senyum-ibu-participant-v1:" + modulus : "";
let adminPublicKey;
const materialIds = new Set(topics.map(({ id }) => id));
const total = questions.length;

function newSession() {
  const random = new Uint8Array(6);
  crypto.getRandomValues(random);
  return {
    code: Array.from(random, (byte) => byte.toString(16).padStart(2, "0")).join(""),
    pre: Array(total).fill(null),
    post: Array(total).fill(null),
    registration: "",
    receipt: "",
    preFinished: false,
    postFinished: false,
    readTopics: [],
    closingSeen: false,
    videoFinished: false,
    practiced: false,
  };
}

function validAnswers(answers) {
  return Array.isArray(answers) && answers.length === total && answers.every(
    (answer, index) => answer === null || (Number.isInteger(answer) && answer >= 0 && answer < questions[index].options.length)
  );
}

function loadSession() {
  if (!storageKey) return newSession();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (saved && /^[a-f0-9]{12}$/.test(saved.code) && typeof saved.registration === "string" && saved.registration && validAnswers(saved.pre) && validAnswers(saved.post)) {
      const preFinished = saved.preFinished === true && !saved.pre.includes(null);
      const receipt = typeof saved.receipt === "string" ? saved.receipt : "";
      const postFinished = preFinished && saved.postFinished === true && receipt.startsWith("SI1:") && !saved.post.includes(null);
      return {
        code: saved.code, pre: saved.pre, post: saved.post, preFinished, postFinished, receipt,
        registration: saved.registration,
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
let finishing = false;
let stage = "pre";
let position = 0;

function saveSession() {
  if (!storageKey) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(session));
  } catch {
    // A storage-disabled browser can complete the current visit without reload.
  }
}

function completedMaterial() {
  return session.preFinished && topicsFinished() && session.closingSeen && session.videoFinished && session.practiced;
}

const educationRoutes = new Set(["materi", "penutup", "video"]);

function topicsFinished() {
  return session.readTopics.length === topics.length;
}

function nextRoute() {
  if (!session.registration) return "daftar";
  if (session.postFinished) return "hasil";
  if (!session.preFinished) return "pretest";
  if (!topicsFinished()) return "materi";
  if (!session.closingSeen) return "penutup";
  return completedMaterial() ? "posttest" : "video";
}

function accessibleRoute(route) {
  if (route === "" || route === "alur") return route;
  if (!session.registration) return "daftar";
  if (route === "pretest" || route === "daftar") return nextRoute();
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
    daftar: "Daftar Sekarang",
    pretest: session.pre.some(answer => answer !== null) ? "Lanjutkan Pretest" : "Mulai Pretest",
    materi: "Lanjut ke Materi",
    penutup: "Lanjut ke Penutup",
    video: "Lanjut ke Video dan Latihan",
    posttest: "Mulai Posttest",
    hasil: "Buka Kode Pengiriman",
  };
  byId("start").querySelector("span").textContent = labels[route];
  byId("pre-link").textContent = session.registration ? "Lanjutkan kegiatan" : "Mulai pendaftaran";
  byId("post-link").disabled = !ready && !session.postFinished;
  byId("post-link").textContent = session.postFinished ? "Buka kode pengiriman" : ready ? "Buka posttest" : "Posttest terkunci";
  byId("open-closing").disabled = !topicsFinished();
  byId("lesson-post").disabled = !ready && !session.postFinished;
  byId("lesson-post").firstChild.textContent = session.postFinished ? "Buka Kode Pengiriman " : "Mulai Posttest ";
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
  for (const id of ["home", "registration", "quiz", "result", "intervention"]) byId(id).hidden = id !== view;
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
  if (route === "daftar") {
    show("registration");
    window.scrollTo(0, 0);
    if (focus) byId("registration-title").focus();
  } else if (route === "pretest" || route === "posttest") {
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

async function getAdminKey() {
  if (!adminPublicKey) adminPublicKey = await RecordCrypto.publicKey(modulus);
  return adminPublicKey;
}

const registrationForm = byId("registration-form");
registrationForm.hidden = !registrationAvailable;
byId("registration-unavailable").hidden = registrationAvailable;
byId("registration-unavailable").textContent = RecordCrypto.available()
  ? "Pindai QR pendaftaran terbaru dari admin untuk mengisi formulir."
  : "Buka situs dengan HTTPS agar pendaftaran dapat dienkripsi.";

registrationForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!registrationAvailable || session.registration) return;
  const name = byId("participant-name").value.trim();
  const weeks = Number(byId("gestational-weeks").value);
  if (!name || name.length > 100 || !Number.isInteger(weeks) || weeks < 1 || weeks > 45) {
    byId("registration-error").textContent = "Isi nama dan usia kandungan dalam minggu (1–45).";
    return;
  }
  if (!byId("consent").checked) return;

  const current = session;
  byId("register").disabled = true;
  byId("registration-error").textContent = "";
  try {
    current.registration = await RecordCrypto.encrypt({ code: current.code, name, weeks }, await getAdminKey());
    registrationForm.reset();
    saveSession();
    go("pretest", { replace: true });
  } catch {
    byId("registration-error").textContent = "Pendaftaran belum tersimpan. Buka QR terbaru atau coba lagi.";
  } finally {
    byId("register").disabled = false;
  }
});

function showResult(focus) {
  byId("receipt-code").value = session.receipt;
  byId("share-receipt").hidden = typeof navigator.share !== "function";
  byId("receipt-status").textContent = "";
  show("result");
  window.scrollTo(0, 0);
  if (focus) byId("result-title").focus();
}

byId("choices").addEventListener("change", (event) => {
  if (finishing) return;
  session[stage][position] = Number(event.target.value);
  saveSession();
  byId("quiz-error").textContent = "";
  updateAnswerCount();
});
byId("quiz-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (finishing) return;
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
  if (stage === "pre") {
    session.preFinished = true;
    saveSession();
    go("materi", { replace: true });
    return;
  }

  finishing = true;
  byId("answer-fieldset").disabled = true;
  byId("next").disabled = true;
  byId("prev").disabled = true;
  const current = session;
  try {
    const answers = await RecordCrypto.encrypt({
      code: current.code, pre: current.pre, post: current.post, completedAt: new Date().toISOString(),
    }, await getAdminKey());
    current.receipt = "SI1:" + current.registration + ":" + answers;
    current.postFinished = true;
    saveSession();
    go("hasil", { replace: true });
  } catch {
    byId("quiz-error").textContent = "Kode belum berhasil dibuat. Tekan Selesaikan Posttest untuk mencoba lagi.";
  } finally {
    finishing = false;
    byId("answer-fieldset").disabled = false;
    byId("next").disabled = false;
    byId("prev").disabled = position === 0;
  }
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

byId("copy-receipt").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(session.receipt);
    byId("receipt-status").textContent = "Kode disalin. Kirim atau tempelkan kode tersebut kepada admin.";
  } catch {
    byId("receipt-code").select();
    byId("receipt-status").textContent = "Kode dipilih. Gunakan fungsi salin di perangkat Ibu.";
  }
});
byId("share-receipt").addEventListener("click", async () => {
  try {
    await navigator.share({ title: "Kode pengiriman Senyum Ibu", text: session.receipt });
  } catch (error) {
    if (error.name !== "AbortError") byId("receipt-status").textContent = "Gunakan tombol Salin Kode untuk Admin.";
  }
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
  go("daftar", { replace: true });
});

saveSession();
if (window.location.hash === "#konten") go("", { replace: true, focus: false });
else followHash();
