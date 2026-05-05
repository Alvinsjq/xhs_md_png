#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

// ==================== CLI Args ====================
const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    console.log(`Usage: node xhs-export.js <input.md> [--output <dir>]

Convert Markdown to Xiaohongshu-ready PNG images (1080×1920).

Options:
  --output, -o  Output directory (default: same as input file)
  --help, -h    Show this help`);
    process.exit(0);
}

let inputFile = null;
let outputDir = null;

for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output' || args[i] === '-o') {
        outputDir = args[++i];
    } else if (!args[i].startsWith('-')) {
        inputFile = args[i];
    }
}

if (!inputFile) {
    console.error('Error: No input file specified');
    process.exit(1);
}

inputFile = path.resolve(inputFile);
if (!fs.existsSync(inputFile)) {
    console.error(`Error: File not found: ${inputFile}`);
    process.exit(1);
}

const baseName = path.basename(inputFile, path.extname(inputFile));
outputDir = outputDir ? path.resolve(outputDir) : path.dirname(inputFile);
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

// ==================== Markdown Processing ====================
function extractTitle(md) {
    const lines = md.split('\n');
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim().startsWith('# ') && !lines[i].trim().startsWith('## ')) {
            const title = lines[i].trim().replace(/^#\s+/, '');
            lines.splice(i, 1);
            return { title, body: lines.join('\n').trim() };
        }
    }
    return { title: '', body: md };
}

const mdContent = fs.readFileSync(inputFile, 'utf-8');
const { title, body } = extractTitle(mdContent);
let bodyHtml = marked.parse(body);
bodyHtml = bodyHtml.replace(/#[^\s#<]+/g, '<span class="tag">$&</span>');

const titleHtml = title ? `<div class="article-title">${title}</div>` : '';
const charCount = body.replace(/\s/g, '').length;
const readMin = Math.max(1, Math.ceil(charCount / 400));

// ==================== CSS (from xhs-tool.html) ====================
const CSS = `
:root { --xhs-red: #ff2442; --xhs-red-light: #fff0f2; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { background: #fff; }
.article-title { font-size: 18px; font-weight: 700; color: #222; line-height: 1.45; margin-bottom: 12px; }
.page-header { display:flex; justify-content:space-between; align-items:center; font-size:10px; color:#999; padding-bottom:6px; margin-bottom:6px; border-bottom:1px solid #f0f0f0; }
.md-body { font-size: 12px; line-height: 1.85; color: #333; word-break: break-word; }
.md-body h1 { font-size: 15px; font-weight: 700; color: #222; margin: 0 0 10px; line-height: 1.45; }
.md-body h2 { font-size: 13px; font-weight: 700; color: #222; margin: 16px 0 8px; padding-bottom: 4px; border-bottom: 2px solid var(--xhs-red); display: inline-block; }
.md-body h3 { font-size: 12px; font-weight: 600; color: #333; margin: 12px 0 5px; }
.md-body h4 { font-size: 11px; font-weight: 600; color: #444; margin: 10px 0 4px; }
.md-body p { margin: 0 0 8px; line-height: 1.85; }
.md-body strong { color: #222; font-weight: 600; }
.md-body em { color: #555; }
.md-body blockquote { margin: 8px 0; padding: 8px 12px; background: #fff8f0; border-left: 3px solid #ff9500; border-radius: 0 8px 8px 0; color: #666; font-size: 11px; line-height: 1.7; }
.md-body blockquote p { margin: 0; }
.md-body ul, .md-body ol { margin: 5px 0 8px; padding-left: 16px; }
.md-body li { margin: 2px 0; line-height: 1.75; }
.md-body li::marker { color: var(--xhs-red); }
.md-body hr { border: none; height: 1px; background: #eee; margin: 12px 0; }
.md-body img { max-width: 100%; border-radius: 8px; margin: 8px 0; display: block; }
.md-body code { background: #f5f5f5; padding: 1px 4px; border-radius: 3px; font-family: 'SF Mono', monospace; font-size: 11px; color: #e74c3c; }
.md-body pre { margin: 8px 0; padding: 10px; background: #f8f8f8; border-radius: 8px; overflow-x: auto; border: 1px solid #eee; }
.md-body pre code { background: transparent; padding: 0; color: #333; font-size: 10.5px; line-height: 1.5; }
.md-body table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 11px; }
.md-body th { background: #f8f8f8; padding: 6px 7px; text-align: left; font-weight: 600; border: 1px solid #eee; }
.md-body td { padding: 6px 7px; border: 1px solid #eee; color: #555; }
.md-body a { color: var(--xhs-red); text-decoration: none; }
.md-body .tag { display: inline-block; padding: 1px 6px; background: var(--xhs-red-light); color: var(--xhs-red); border-radius: 12px; font-size: 10px; margin: 1px 3px 1px 0; }
`;

// ==================== Pagination Logic (runs in browser) ====================
const PAGINATION_JS = `
async function buildPages(bodyHtml, titleHtml, opts) {
    const tmp = document.createElement('div');
    tmp.className = 'md-body';
    tmp.innerHTML = bodyHtml;
    const blocks = Array.from(tmp.children).map(c => c.outerHTML);

    const totalW = opts.width + 32;
    const totalH = opts.pageH + 38;
    const page = document.createElement('div');
    page.style.cssText = 'width:' + totalW + 'px;height:' + totalH + 'px;overflow:hidden;padding:14px 16px 24px;box-sizing:border-box;background:#fff';
    const mdBody = document.createElement('div');
    mdBody.className = 'md-body';
    page.appendChild(mdBody);
    document.body.appendChild(page);

    const pages = [];
    let isFirstPage = true;

    function finalizePage() {
        pages.push(mdBody.innerHTML);
        mdBody.innerHTML = '';
        isFirstPage = false;
    }

    function addBlock(html) {
        const frag = document.createElement('div');
        frag.innerHTML = html;
        while (frag.firstChild) mdBody.appendChild(frag.firstChild);
    }

    for (let i = 0; i < blocks.length; i++) {
        if (isFirstPage && titleHtml && mdBody.children.length === 0) {
            addBlock(titleHtml);
        }
        addBlock(blocks[i]);

        if (page.scrollHeight > page.clientHeight) {
            const lastBlock = mdBody.lastElementChild;
            mdBody.removeChild(lastBlock);
            if (mdBody.children.length > 0) {
                finalizePage();
                addBlock(lastBlock.outerHTML);
                if (page.scrollHeight > page.clientHeight && mdBody.children.length === 1) {
                    finalizePage();
                }
            } else {
                addBlock(lastBlock.outerHTML);
                finalizePage();
            }
        }
    }
    if (mdBody.children.length > 0) finalizePage();

    document.body.removeChild(page);
    return pages;
}
`;

// ==================== Main ====================
async function main() {
    const puppeteer = require('puppeteer-core');
    console.log('Launching browser...');
    const browser = await puppeteer.launch({
        headless: true,
        executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    });
    const page = await browser.newPage();

    // Set viewport to 390px wide (same as web tool)
    await page.setViewport({ width: 390, height: 800, deviceScaleFactor: 1 });

    // Build the template HTML with pagination
    const templateHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>${CSS}</style></head>
<body>
<script>
${PAGINATION_JS}
<\/script>
</body></html>`;

    await page.setContent(templateHtml, { waitUntil: 'domcontentloaded' });

    // Run pagination in browser context
    const pageHtmlStr = JSON.stringify(bodyHtml);
    const titleHtmlStr = JSON.stringify(titleHtml);

    const pages = await page.evaluate(async (bodyHtml, titleHtml, readMin, totalPages_placeholder) => {
        // Parse HTML into pages
        const contentW = 390 - 32;
        const pageH = 693 - 38 - 24; // previewH - padding - header
        const rawPages = await buildPages(bodyHtml, titleHtml, { width: contentW, pageH });
        const total = rawPages.length;

        // Build final page HTML with header
        return rawPages.map((content, i) => {
            const header = '<div class="page-header"><span>📖 约' + readMin + '分钟</span><span>' + (i + 1) + ' / ' + total + '</span></div>';
            return '<div class="md-body">' + header + content + '</div>';
        });
    }, bodyHtml, titleHtml, readMin);

    const totalPages = pages.length;
    console.log(`Parsed ${totalPages} page(s). Taking screenshots...`);

    // Screenshot each page
    const scale = 1080 / 390; // 2.769...
    const pageW = 390;
    const pageH = 693;

    // Set viewport with deviceScaleFactor for high-res output
    await page.setViewport({ width: pageW, height: pageH, deviceScaleFactor: scale });

    for (let i = 0; i < pages.length; i++) {
        const pageContent = pages[i];
        const fullHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>${CSS}</style></head>
<body style="margin:0;padding:14px 16px 24px;box-sizing:border-box;width:${pageW}px;height:${pageH}px;background:#fff">
${pageContent}
</body></html>`;

        await page.setContent(fullHtml, { waitUntil: 'domcontentloaded' });
        await new Promise(r => setTimeout(r, 100));

        const outPath = path.join(outputDir, `${baseName}_page_${i + 1}.png`);
        await page.screenshot({ path: outPath, type: 'png' });
        console.log(`  ✓ ${outPath}`);
    }

    await browser.close();
    console.log(`\nDone! ${totalPages} image(s) exported at 1080×1920.`);
}

main().catch(err => {
    console.error('Export failed:', err.message);
    process.exit(1);
});
