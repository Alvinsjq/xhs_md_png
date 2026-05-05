# xhs-export

将 Markdown 文章导出为小红书图片（1080×1920 PNG）。

## 安装

```bash
npm install
```

需要系统安装 Google Chrome（macOS 默认路径 `/Applications/Google Chrome.app`）。

## 使用

```bash
# 基本用法
node xhs-export.js article.md

# 指定输出目录
node xhs-export.js article.md -o ./output
```

输出文件命名：`{文章名}_page_1.png`, `{文章名}_page_2.png`, ...

## 功能

- 自动提取 Markdown 第一个 `# ` 标题作为文章标题
- 首页显示大标题，后续页显示阅读时间 + 页码
- `#标签` 自动转换为红色标签样式
- 分页逻辑与 xhs-tool.html 浏览器版一致
- 输出 1080×1920 PNG（小红书竖版图片）
