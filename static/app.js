const $ = (id) => document.getElementById(id);
const MAX_BYTES = 10 * 1024 * 1024;
// 部署平台会拒绝约 1 MB 以上的请求，所以大图先在浏览器里缩小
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
  if (!TYPES.includes(file.type)) return setStatus("只支持 JPG、PNG 和 WebP 图片", true);
  if (file.size > MAX_BYTES) return setStatus("图片超过 10 MB，请压缩后再试", true);
  current = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  $("preview").src = previewUrl;
  $("preview").hidden = false;
  $("prompt").hidden = true;
  $("original").textContent = `原文件名：${file.name}`;
  $("result").hidden = true;
  $("submit").disabled = false;
  setStatus("图片已选好，点击“开始识别”。");
}

async function shrink(file) {
  if (file.size <= UPLOAD_BYTES) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("图片无法读取，文件可能已损坏");
  }
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  try {
    for (const side of [2560, 2048, 1600, 1200, 800]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      // JPEG 没有透明通道，透明部分铺成白色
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
  throw new Error("图片太大，无法自动缩小，请压缩后再试");
}

function render(data, file) {
  // 模型输出一律按纯文本显示
  $("category").textContent = data.category;
  $("summary").textContent = data.summary;
  // 上传的可能是缩小后的 JPEG，文件名仍用原图的扩展名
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
  setStatus("正在识别，请稍候…");
  try {
    const body = new FormData();
    body.append("file", await shrink(current), "image");
    const resp = await fetch("/api/analyze", { method: "POST", body });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const fallback = resp.status === 413 ? "图片太大，请压缩后再试" : "识别失败，请重试";
      throw new Error(typeof data.detail === "string" ? data.detail : fallback);
    }
    render(data, current);
    setStatus("识别完成");
  } catch (err) {
    setStatus(err instanceof TypeError ? "连不上服务，请稍后重试" : err.message, true);
  } finally {
    busy = false;
    $("submit").disabled = $("file").disabled = false;
  }
}

$("file").addEventListener("change", (e) => { choose(e.target.files[0]); e.target.value = ""; });
$("submit").addEventListener("click", submit);
$("copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("filename").textContent);
  $("copy").textContent = "已复制";
  setTimeout(() => { $("copy").textContent = "复制"; }, 1500);
});
for (const type of ["dragover", "dragleave", "drop"]) {
  $("drop").addEventListener(type, (e) => {
    e.preventDefault();
    $("drop").classList.toggle("over", type === "dragover");
    if (type === "drop") choose(e.dataTransfer.files[0]);
  });
}
