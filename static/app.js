const $ = (id) => document.getElementById(id);
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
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

function render(data) {
  // 模型输出一律按纯文本显示
  $("category").textContent = data.category;
  $("summary").textContent = data.summary;
  $("filename").textContent = data.suggested_filename;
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
    body.append("file", current);
    const resp = await fetch("/api/analyze", { method: "POST", body });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(typeof data.detail === "string" ? data.detail : "识别失败，请重试");
    render(data);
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
