const $ = (id) => document.getElementById(id);
const MAX_BYTES = 10 * 1024 * 1024;
// The hosting platform rejects requests over about 1 MB, so shrink large images in the browser first
const UPLOAD_BYTES = 900 * 1024;
const EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const TYPES = Object.keys(EXTENSIONS);
let current = null;
let previewUrl = null;
let busy = false;

function setStatus(text, isError = false) {
  $("status").textContent = text;
  $("status").classList.toggle("error", isError);
}

function choose(file) {
  if (!file || busy) return;
  if (!TYPES.includes(file.type)) return setStatus("Only JPG, PNG and WebP images are supported.", true);
  if (file.size > MAX_BYTES) return setStatus("The image is larger than 10 MB. Please use a smaller one.", true);
  current = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  $("preview").src = previewUrl;
  $("preview").hidden = false;
  $("prompt").hidden = true;
  $("original").textContent = `Original name: ${file.name}`;
  $("result").hidden = true;
  $("submit").disabled = false;
  setStatus("Image ready. Select “Analyze image” to start.");
}

async function shrink(file) {
  if (file.size <= UPLOAD_BYTES) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("This image can’t be read. The file may be damaged.");
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  try {
    for (const side of [2560, 2048, 1600, 1200, 800]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      // JPEG has no transparency, so fill transparent areas with white
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.75]) {
        const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
        if (blob && blob.size <= UPLOAD_BYTES) return blob;
      }
    }
  } finally {
    bitmap.close();
  }
  throw new Error("This image is too large to shrink automatically. Please use a smaller one.");
}

function render(data, file) {
  // Always show model output as plain text
  $("category").textContent = data.category;
  $("summary").textContent = data.summary;
  // The upload may be a shrunken JPEG, so keep the original image's extension
  $("filename").textContent = data.suggested_filename.replace(/\.[^.]+$/, EXTENSIONS[file.type]);
  $("tags").replaceChildren(...data.tags.map((tag) => {
    const row = document.createElement("tr");
    const name = document.createElement("th");
    const value = document.createElement("td");
    name.scope = "row";
    name.textContent = tag.name;
    value.textContent = tag.value;
    row.append(name, value);
    return row;
  }));
  $("result").hidden = false;
}

async function submit() {
  if (!current || busy) return;
  busy = true;
  $("submit").disabled = $("file").disabled = true;
  $("result").hidden = true;
  setStatus("Analyzing…");
  try {
    const body = new FormData();
    body.append("file", await shrink(current), "image");
    const resp = await fetch("/api/analyze", { method: "POST", body });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const fallback = resp.status === 413 ? "The image is too large. Please use a smaller one." : "Analysis failed. Please try again.";
      throw new Error(typeof data.detail === "string" ? data.detail : fallback);
    }
    render(data, current);
    setStatus("Done");
  } catch (err) {
    setStatus(err instanceof TypeError ? "Can’t reach the server. Please try again later." : err.message, true);
  } finally {
    busy = false;
    $("submit").disabled = $("file").disabled = false;
  }
}

$("file").addEventListener("change", (e) => { choose(e.target.files[0]); e.target.value = ""; });
$("submit").addEventListener("click", submit);
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("filename").textContent);
  $("copy").textContent = "Copied";
  setTimeout(() => { $("copy").textContent = "Copy"; }, 1500);
});
for (const type of ["dragover", "dragleave", "drop"]) {
  $("drop").addEventListener(type, (e) => {
    e.preventDefault();
    $("drop").classList.toggle("over", type === "dragover");
    if (type === "drop") choose(e.dataTransfer.files[0]);
  });
}
