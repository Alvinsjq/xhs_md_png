# 小红书图片导出

将 Markdown 文章导出为小红书图片（1080×1920 PNG，每页一张）。

用户输入: $ARGUMENTS

## 工具位置

- 脚本: `tools/xhs/xhs-export.js`
- 依赖: `tools/xhs/package.json`（marked + puppeteer-core）

## 执行流程

### 1. 确认环境

检查 `tools/xhs/node_modules` 是否存在，不存在则安装：

```bash
cd /Users/alvin/Documents/AI_Learn/xhs/xhs/tools/xhs && npm install
```

### 2. 确定输入文件

- 用户指定了文件路径 → 直接使用
- 未指定 → 在当前目录及子目录查找 `.md` 文件，列出供用户选择

### 3. 执行导出

```bash
cd /Users/alvin/Documents/AI_Learn/xhs/xhs/tools/xhs && node xhs-export.js <markdown文件绝对路径> [-o <输出目录>]
```

- 默认输出到 markdown 文件所在目录
- 用户可通过 `-o` 指定输出目录

### 4. 汇报结果

告知用户：
- 导出了多少张图片
- 每张图片的文件路径
- 图片尺寸（1080×1920）
