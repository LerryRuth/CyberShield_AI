// Watch Demo Button
const watchDemo = document.getElementById("watchDemo");

if (watchDemo) {
    watchDemo.addEventListener("click", function () {

        const demoModal = new bootstrap.Modal(
            document.getElementById("demoModal")
        );

        demoModal.show();

    });
}


// Mobile Navbar Auto Close
const navLinks = document.querySelectorAll(".navbar-nav .nav-link");

const navbarMenu = document.getElementById("navbarMenu");

navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        if (window.innerWidth < 992) {

            const bsCollapse = bootstrap.Collapse.getOrCreateInstance(
                navbarMenu,
                { toggle: false }
            );

            bsCollapse.hide();

        }

    });

});


// Active Navigation
navLinks.forEach(function (link) {

    link.addEventListener("click", function () {

        navLinks.forEach(function (item) {
            item.classList.remove("active");
        });

        this.classList.add("active");

    });

});


// Shared Result Renderer (used by both Text and OCR scan)
const predictionResult = document.getElementById("predictionResult");
const resultCategory = document.getElementById("resultCategory");
const resultLangBadge = document.getElementById("resultLangBadge");
const resultMeta = document.getElementById("resultMeta");

function renderPredictionResult(info) {
    if (!predictionResult) return;

    predictionResult.classList.remove("d-none");
    resultCategory.textContent = info.category ?? "-";
    resultLangBadge.textContent = info.language ? String(info.language).toUpperCase() : "INFO";

    const scoreText =
        info.confidence !== undefined
            ? `Confidence: ${info.confidence}`
            : info.score !== undefined
            ? `Score: ${info.score}`
            : "";

    const labelPart = info.label_id !== undefined ? `Label ID: ${info.label_id}` : "";
    resultMeta.textContent = [labelPart, scoreText].filter(Boolean).join(" | ");
}

function renderPredictionError(message) {
    if (!predictionResult) return;

    predictionResult.classList.remove("d-none");
    resultCategory.textContent = "Error";
    resultLangBadge.textContent = "Error";
    resultMeta.textContent = message;
}


// Text Threat Detection API Call
const predictBtn = document.getElementById("predictBtn");
const threatInput = document.getElementById("threatInput");

if (predictBtn && threatInput) {
    predictBtn.addEventListener("click", async function () {
        const text = threatInput.value.trim();

        if (!text) {
            predictionResult.classList.remove("d-none");
            resultCategory.textContent = "Please enter text first";
            resultLangBadge.textContent = "Notice";
            resultMeta.textContent = "";
            return;
        }

        predictBtn.disabled = true;
        const originalBtnHtml = predictBtn.innerHTML;
        predictBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Analyzing...';

        try {
            const response = await fetch("/api/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: text }),
            });

            const payload = await response.json();

            if (!response.ok || payload.status !== "success") {
                throw new Error(payload.error || payload.message || "Prediction failed");
            }

            renderPredictionResult(payload.data);
        } catch (err) {
            renderPredictionError(err.message);
        } finally {
            predictBtn.disabled = false;
            predictBtn.innerHTML = originalBtnHtml;
        }
    });
}


// Screenshot (OCR) Threat Detection API Call
const ocrPredictBtn = document.getElementById("ocrPredictBtn");
const screenshotInput = document.getElementById("screenshotInput");
const ocrTextPreview = document.getElementById("ocrTextPreview");

if (ocrPredictBtn && screenshotInput) {
    ocrPredictBtn.addEventListener("click", async function () {
        const file = screenshotInput.files && screenshotInput.files[0];

        if (!file) {
            predictionResult.classList.remove("d-none");
            resultCategory.textContent = "Please select a screenshot image first";
            resultLangBadge.textContent = "Notice";
            resultMeta.textContent = "";
            return;
        }

        ocrPredictBtn.disabled = true;
        const originalBtnHtml = ocrPredictBtn.innerHTML;
        ocrPredictBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Scanning Image...';

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("/api/predict-image", {
                method: "POST",
                body: formData,
            });

            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload.error || payload.message || "OCR scan failed");
            }

            if (ocrTextPreview) {
                ocrTextPreview.value = payload.ocr_text || "";
            }

            if (!payload.ocr_text) {
                predictionResult.classList.remove("d-none");
                resultCategory.textContent = "No readable text found";
                resultLangBadge.textContent = "OCR";
                resultMeta.textContent = payload.message || "Try a clearer screenshot.";
                return;
            }

            // Supports either { status: "success", data: {...}, ocr_text: "..." }
            // or { ocr_text: "...", prediction: {...} }
            const info = payload.data || payload.prediction || payload;
            renderPredictionResult(info);
        } catch (err) {
            renderPredictionError(err.message);
        } finally {
            ocrPredictBtn.disabled = false;
            ocrPredictBtn.innerHTML = originalBtnHtml;
        }
    });
}