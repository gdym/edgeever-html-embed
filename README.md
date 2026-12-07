# HTML 交互块（EdgeEver 插件）

把笔记里的单文件 HTML 附件渲染成可交互的内嵌块：关系图、时间线、计算器等 HTML 页面直接在笔记里运行。

## 用法

1. 把单文件 HTML（自包含、无外部依赖最好）作为附件上传到目标笔记。
2. 打开该笔记，从插件菜单运行「插入 HTML 交互块」。
3. 块内即渲染该 HTML 页面，可交互，可全屏；默认高度可在插件设置里调整。

## 说明

- 页面在沙箱 iframe（`allow-scripts allow-popups`）中运行，与宿主隔离。
- 一篇笔记有多个 HTML 附件时默认插入第一个。
- 插件仅在 Web 与桌面端运行；Android/iOS 原生 App 不运行插件，移动端请用网页版查看。
- 权限：`editor:read/write`、`ui:embeds`、`ui:commands`、`ui:notices`、`resources:read`。不联网、不收集数据。
