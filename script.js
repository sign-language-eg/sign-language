// ===== مترجم الإشارات - Teachable Machine =====
const MODEL_URL = "./";
const imageInput = document.getElementById("imageInput");
const preview = document.getElementById("preview");
const analyzeBtn = document.getElementById("analyzeBtn");
const result = document.getElementById("result");

let model = null;
let selectedFile = null;

function loadScript(src) {
  return new Promise(function (resolve, reject) {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function loadModel() {
  if (model) return model;
  await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@latest/dist/tf.min.js");
  await loadScript("https://cdn.jsdelivr.net/npm/@teachablemachine/image@latest/dist/teachablemachine-image.min.js");
  model = await tmImage.load(MODEL_URL + "model.json", MODEL_URL + "metadata.json");
  return model;
}

imageInput.addEventListener("change", function () {
  selectedFile = imageInput.files[0];
  if (!selectedFile) return;
  preview.src = URL.createObjectURL(selectedFile);
  preview.style.display = "block";
  result.innerHTML = "";
});

analyzeBtn.addEventListener("click", async function () {
  if (!selectedFile) {
    alert("اختار صورة إيد الأول 🤟");
    return;
  }
  result.innerHTML = "<h2>⏳ جاري تحميل الموديل وترجمة الإشارة...</h2>";
  try {
    const m = await loadModel();
    const prediction = await m.predict(preview);
    prediction.sort(function (a, b) { return b.probability - a.probability; });

    const best = prediction[0];
    const percent = Math.round(best.probability * 100);

    let bars = "";
    prediction.forEach(function (p) {
      const pc = Math.round(p.probability * 100);
      bars += `
        <div style="margin:10px 0">
          <div style="display:flex;justify-content:space-between;font-weight:700">
            <span>${p.className}</span><span>${pc}%</span>
          </div>
          <div style="height:14px;background:#e5e7eb;border-radius:50px;overflow:hidden">
            <div style="height:100%;width:${pc}%;background:linear-gradient(90deg,#818cf8,#4f46e5);border-radius:50px"></div>
          </div>
        </div>`;
    });

    result.innerHTML = `
      <h2>🤟 الإشارة دي: ${best.className}</h2>
      <p style="text-align:center;font-size:18px">نسبة تأكد الموديل: <b>${percent}%</b></p>
      <h3>كل الاحتمالات:</h3>
      ${bars}
      <button id="speakBtn">🔊 اسمع النتيجة</button>`;

    document.getElementById("speakBtn").addEventListener("click", function () {
      const voice = new SpeechSynthesisUtterance("الإشارة دي " + best.className);
      voice.lang = "ar-EG";
      speechSynthesis.speak(voice);
    });
  } catch (e) {
    console.error(e);
    result.innerHTML = "<h2>❌ حصلت مشكلة في تحميل الموديل، اتأكد من النت وجرب تاني</h2>";
  }
});

// تسجيل الدخول
const loginLink = document.getElementById("loginLink");
const loginModal = document.getElementById("loginModal");

loginLink.addEventListener("click", function (e) {
  e.preventDefault();
  loginModal.style.display = "flex";
});

document.getElementById("closeModal").addEventListener("click", function () {
  loginModal.style.display = "none";
});

document.getElementById("loginBtn").addEventListener("click", function () {
  const name = document.getElementById("loginName").value.trim();
  if (!name) { alert("اكتب اسمك الأول"); return; }
  localStorage.setItem("signUser", name);
  loginLink.textContent = "👋 " + name;
  loginModal.style.display = "none";
});

const savedUser = localStorage.getItem("signUser");
if (savedUser) loginLink.textContent = "👋 " + savedUser;
let webcam = null;
let webcamOn = false;
const webcamBtn = document.getElementById("webcamBtn");

webcamBtn.addEventListener("click", async () => {
  if (webcamOn) {
    webcam.stop();
    webcamOn = false;
    webcamBtn.textContent = "📷 تشغيل الكاميرا";
    document.getElementById("webcam-container").innerHTML = "";
    document.getElementById("webcam-result").textContent = "";
    return;
  }
  webcamBtn.textContent = "جاري التشغيل...";
  await loadModel();
  webcam = new tmImage.Webcam(300, 300, true);
  await webcam.setup();
  await webcam.play();
  webcamOn = true;
  webcamBtn.textContent = "⏹ إيقاف الكاميرا";
  document.getElementById("webcam-container").appendChild(webcam.canvas);
  loopWebcam();
});

async function loopWebcam() {
  if (!webcamOn) return;
  webcam.update();
  const prediction = await model.predict(webcam.canvas);
  prediction.sort((a, b) => b.probability - a.probability);
  const top = prediction[0];
  document.getElementById("webcam-result").textContent =
    top.className + " - " + Math.round(top.probability * 100) + "%";
  requestAnimationFrame(loopWebcam);
}
