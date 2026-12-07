// HTML 交互块 — EdgeEver plugin
// Renders an HTML attachment of the current note as an interactive
// embedded block (sandboxed iframe running the single-file HTML page).
//
// v1.0.3: load via Blob URL instead of srcdoc. In sandboxed srcdoc
// frames, in-page anchor (fragment) navigation can reload the frame
// into a blank document; Blob URL documents handle fragment
// navigation in-document. Also guards against host re-mount races
// (stale async mounts abort) and adds reload / height controls.

const EMBED_TYPE = "html";
let mountSeq = 0;

function el(tag, style, text) {
  const node = document.createElement(tag);
  if (style) node.style.cssText = style;
  if (text != null) node.textContent = text;
  return node;
}

function btn(label) {
  return el(
    "button",
    "cursor:pointer;border:1px solid rgba(0,0,0,.18);background:transparent;border-radius:6px;padding:2px 10px;font-size:12px;color:inherit;",
    label
  );
}

async function mountEmbed(context, container, embed) {
  const seq = ++mountSeq;
  container.innerHTML = "";
  const baseHeight =
    (embed.data && typeof embed.data.height === "number" && embed.data.height) ||
    (await context.settings.get("default-height")) ||
    640;
  if (seq !== mountSeq) return () => {};

  const wrap = el(
    "div",
    "border:1px solid var(--ee-border,#d9d9d9);border-radius:10px;overflow:hidden;background:#fff;"
  );
  const bar = el(
    "div",
    "display:flex;align-items:center;gap:8px;padding:6px 10px;font-size:12px;color:#555;background:rgba(0,0,0,.04);border-bottom:1px solid rgba(0,0,0,.08);"
  );
  const title = el("span", "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;", embed.title || "HTML 交互块");
  const status = el("span", "opacity:.75;", "加载中…");
  const tallBtn = btn("加高");
  const reloadBtn = btn("重新加载");
  const fullBtn = btn("全屏");
  bar.append(title, status, tallBtn, reloadBtn, fullBtn);

  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts allow-popups");
  frame.style.cssText = `display:block;width:100%;height:${baseHeight}px;border:0;background:#fff;`;
  frame.title = embed.title || "HTML embed";

  let tall = false;
  tallBtn.addEventListener("click", () => {
    tall = !tall;
    frame.style.height = tall ? "1100px" : `${baseHeight}px`;
    tallBtn.textContent = tall ? "标准高" : "加高";
  });
  fullBtn.addEventListener("click", () => {
    if (frame.requestFullscreen) frame.requestFullscreen();
  });

  wrap.append(bar, frame);
  container.append(wrap);

  let objectUrl = null;
  async function load() {
    status.textContent = "加载中…";
    try {
      const blob = await context.resources.read(embed.resourceId);
      if (seq !== mountSeq) return;
      const htmlBlob = new Blob([await blob.text()], { type: "text/html" });
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(htmlBlob);
      frame.src = objectUrl;
      status.textContent = "";
    } catch (err) {
      if (seq !== mountSeq) return;
      status.textContent = "读取附件失败";
      frame.srcdoc =
        "<p style='font-family:sans-serif;padding:16px;color:#b00;'>无法读取 HTML 附件（可能已被删除）。请重新上传附件后删除此块再插入。</p>";
    }
  }
  reloadBtn.addEventListener("click", load);
  await load();

  return () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    frame.removeAttribute("src");
    container.innerHTML = "";
  };
}

async function insertHtmlEmbed(context) {
  const doc = await context.editor.getDocument();
  if (!doc) {
    context.ui.showNotice("请先打开一篇笔记再插入 HTML 交互块。");
    return;
  }
  const resources = await context.resources.list(doc.noteId);
  const htmls = resources.filter(
    (r) =>
      (r.filename && /\.html?$/i.test(r.filename)) ||
      r.mimeType === "text/html"
  );
  if (htmls.length === 0) {
    context.ui.showNotice("这篇笔记还没有 HTML 附件。先把单文件 HTML 上传为附件，再点插入。");
    return;
  }
  const target = htmls[0];
  await context.editor.insertEmbed({
    type: EMBED_TYPE,
    resourceId: target.id,
    title: target.filename || "HTML 交互块",
    data: {},
  });
  if (htmls.length > 1) {
    context.ui.showNotice(
      `已插入「${target.filename}」。这篇笔记有 ${htmls.length} 个 HTML 附件，默认用了第一个；需要换的先删块，把目标文件改名排到最前或只留一个再插入。`
    );
  } else {
    context.ui.showNotice(`已插入 HTML 交互块「${target.filename}」。`);
  }
}

export default {
  activate(context) {
    const disposeRenderer = context.editor.embeds.register({
      type: EMBED_TYPE,
      mount(container, embed) {
        return mountEmbed(context, container, embed);
      },
    });
    const disposeCommand = context.commands.register({
      id: "insert-html-embed",
      title: "插入 HTML 交互块",
      run: () => insertHtmlEmbed(context),
    });
    return () => {
      disposeRenderer();
      disposeCommand();
    };
  },
};
