#!/usr/bin/env node
/**
 * 调色板审计（只报告，不阻断构建）。
 *
 * 口径（用户明确要求）：
 *   1. 只统计源码里的“源色值”，不模拟运行时色调/透明度叠加；
 *   2. 世界层与 UI 层分开统计；
 * 闸门分层（2026-11-19 起， chore/unlock-presentation-gates）：
 *   - 逻辑兜底层（`?art=0`）：程序化绘制兜底，必须严格 24 色世界调色板 +
 *     9 色 UI 基础语义 Token，且零外部图片请求（后者由 `check-art-assets.mjs`
 *     的 `?art=0` 零素材请求断言守，不在本脚本重复）。本脚本扫的就是这一层。
 *   - 表现层（`?art=1`，默认）：允许全色域像素图集、WebGL 光照与混合色调，
 *     不受 24 色预算约束。`src/render/art1/`（tile 图集管线与灯光）、
 *     `src/render/fx-ambient/`（环境微动效：草摆、涟漪、漂移点、镜头阻尼）
 *     与资产图集目录（`public/assets/`，含 `public/assets/art1/` 的测试图集）
 *     在本脚本里显式放行，不计入世界层 / UI 层统计。
 *     两个放行目录都已有实现（见 `docs/adr/ADR_ART1_ATLAS_PRESENTATION.md`）；
 *     放行不是「那里不会有源色值」——`lighting.ts` 里就有 0xffc27a 这类
 *     灯光色，它**必须**不属 24 色口径（加色光照用色板实色会被压成灰），
 *     所以这条排除是实指而非预防。
 *
 * 口径（用户明确要求）：
 *   1. 只统计源码里的“源色值”，不模拟运行时色调/透明度叠加；
 *   2. 世界层与 UI 层分开统计；
 *   3. 来源：世界 = ?art=0 兜底渲染路径（src/main.ts、src/render/ 递归但排除
 *            src/render/art1/、src/render/fx-ambient/、src/scenes/*.ts，含 palette.ts 的 token 定义）、
 *            src/world/prefabs.json 的 palette 槽位；
 *            UI   = src/styles/*.css（CSS 变量与字面量；v2 起样式搬出 index.html）、
 *                   index.html 里若仍有 <style> 也扫、src/ui/*.ts 的内联颜色；
 *   4. 除 0xRRGGBB 外，Phaser 文本颜色以 '#rrggbb' 字符串出现，同样计入（否则会漏 5 个画布文字色）；
 *   5. alpha/透明度不单独算颜色；rgba() 只取 RGB 三分量归一为 #rrggbb。
 *
 * 计数口径：
 *   - “使用次数”= 应用/引用站点数：字面量、UI.xxx token 引用、var(--x) 引用、prefab palette 槽位；
 *   - palette.ts 的 token 定义、CSS 变量的定义不计为使用，单独统计；
 *   - 每文件“字面量统计”用于手算核对，含 palette.ts 的 22 个 0x 定义。
 *
 * 用法：
 *   node scripts/audit-palette.mjs            # 人读报告（stdout）
 *   node scripts/audit-palette.mjs --json     # 机器可读 JSON（stdout）
 *   node scripts/audit-palette.mjs --strict   # 超预算时退出码 1（默认只报告，退出码 0）
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import {
  normalizeHex,
  parsePaletteTokens,
  stripBlockComments,
  stripLineComments,
} from './lib/palette-tokens.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUDGET = { world: 24, ui: 9 };

/** 提案：24 色世界调色板。前 16 色为原材料表，W17–W24 为 2026-10-21 ADR 新增材料/光色。 */
const PROPOSED_WORLD = [
  { hex: '#14110d', role: '最暗/轮廓/阴影/眼睛（合并 ink、shadow、sky）' },
  { hex: '#1b211c', role: '深土/树冠暗部/街巷暗（旧 soil；2026-10-27 补记：那句“当前 soil 定义未引用，保留槽”已过期——`WORLD.soil` 这个写法今天在 src/ 与 test/ 下 23 处、横跨 7 个文件）' },
  { hex: '#2d3b2e', role: '草地基色' },
  { hex: '#334234', role: '草地亮部/树冠亮部' },
  { hex: '#3e433f', role: '石/灰泥基色' }, // 2026-10-20 明度重排方案 A：原 #3a3f3b
  { hex: '#4a4f42', role: '广场/道路/石材亮部' },
  { hex: '#3b3423', role: '农田土' },
  { hex: '#8a5a44', role: '木/砖墙基色（建筑主体）' },
  { hex: '#4a3f39', role: '木/屋顶暗部（屋顶、树干、伞杆）' },
  { hex: '#c9a86a', role: '暖色饰边/脚手架/旗帜/浅木' },
  { hex: '#e3a13c', role: '焦点琥珀（窗光、进度、路灯、祭坛符号）' },
  { hex: '#e0b48c', role: '皮肤' },
  { hex: '#30506b', role: '斗篷基色' },
  { hex: '#223a4d', role: '斗篷暗部' },
  { hex: '#c06a3e', role: '围巾/强调橙（同时给故障与暖色点缀）' },
  { hex: '#d8dad3', role: '烟/纸片/雨/高光浅色' },
  { hex: '#c2b39a', role: '灰泥墙/浅色纸面（书阁主体）' },
  { hex: '#9c4f3c', role: '陶瓦/砖（工坊屋顶、干草垛）' },
  { hex: '#5f8a74', role: '铜绿屋顶（书阁塔楼）' },
  { hex: '#3d6b7a', role: '水（水洼、雾、冷反光）' },
  { hex: '#4e6241', role: '苔（石缝、树冠、绿化带）' },
  { hex: '#18242b', role: '冷影（檐下、底部、雾的冷暗层）' },
  { hex: '#f2c879', role: '暖高光（窗芯、灯芯、祭坛符文）' },
  { hex: '#5a463e', role: '炭黑（暗瓦、烟囱、铁器）' },
];

/**
 * 提案：9 色 UI 调色板 v2（2026-12-17 视觉翻新后的深潮汐色系）。
 * 源色仍只定义在 `src/styles/tokens.css`，其余样式文件一律 color-mix() 派生。
 */
const PROPOSED_UI = [
  { hex: '#f4ecd8', role: '纸面/深底亮文字' },
  { hex: '#1d1a14', role: '纸上墨字' },
  { hex: '#9aa69c', role: '次要文字（深底）' },
  { hex: '#12181a', role: '面板底' },
  { hex: '#5e6f6c', role: '结构边框' },
  { hex: '#263330', role: '面板内部细线/点线（不承担 3:1）' },
  { hex: '#e3a13c', role: '强调/焦点（与琥珀同值）' },
  { hex: '#070b0c', role: '页面底/投影' },
  { hex: '#d97757', role: '警告/错误' },
];

const PROPOSED_WORLD_HEX = PROPOSED_WORLD.map((item) => item.hex);
const PROPOSED_UI_HEX = PROPOSED_UI.map((item) => item.hex);

// ---------------------------------------------------------------- file lists

function read(rel) {
  return readFileSync(path.join(ROOT, rel), 'utf8');
}

function listFiles(relDir, ext) {
  const dir = path.join(ROOT, relDir);
  return readdirSync(dir)
    .filter((name) => name.endsWith(ext))
    .sort()
    .map((name) => path.posix.join(relDir, name));
}

/** 表现层放行目录：?art=1 的像素图集与 WebGL 光照混合色不属 24 色预算口径。 */
const ART1_DIR = 'src/render/art1';

/** 环境微动效层：与本层自己的视觉时钟/PRNG 一起豁免，不计入 24 色预算口径。 */
const FX_AMBIENT_DIR = 'src/render/fx-ambient';

/** 资产图集目录：位图素材清单与图集，同属表现层放行。 */
const ATLAS_DIRS = ['public/assets'];

/** 递归列目录下的 .ts 文件；放行目录（art1/ 与资产图集）跳过。 */
function listTsRecursive(relDir) {
  const out = [];
  const walk = (dir) => {
    let entries;
    try {
      entries = readdirSync(path.join(ROOT, dir));
    } catch {
      return; // 目录还不存在（如 src/render/art1/）：放行是约定，无目录即无文件可放。
    }
    for (const name of entries.sort()) {
      const rel = path.posix.join(dir, name);
      if (rel === ART1_DIR || rel === FX_AMBIENT_DIR || ATLAS_DIRS.includes(rel)) continue;
      const full = path.join(ROOT, rel);
      if (statSync(full).isDirectory()) {
        walk(rel);
      } else if (name.endsWith('.ts')) {
        out.push(rel);
      }
    }
  };
  walk(relDir);
  return out;
}

const WORLD_FILES = [
  'src/main.ts',
  ...listTsRecursive('src/render'),
  ...listFiles('src/scenes', '.ts'),
];
const UI_TS_FILES = listFiles('src/ui', '.ts');
const PREFABS_FILE = 'src/world/prefabs.json';
const HTML_FILE = 'index.html';
/** v2：UI 样式全部搬出 index.html，按模块拆在 src/styles/ 下。 */
const UI_CSS_FILES = listFiles('src/styles', '.css');
const PALETTE_FILE = 'src/world/palette-data.ts';

// ---------------------------------------------------------------- color utils

const clamp255 = (value) => Math.max(0, Math.min(255, Math.round(value)));

function hexToRgb(hex) {
  const raw = hex.replace('#', '');
  return {
    r: parseInt(raw.slice(0, 2), 16),
    g: parseInt(raw.slice(2, 4), 16),
    b: parseInt(raw.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((value) => clamp255(value).toString(16).padStart(2, '0')).join('')}`;
}

function rgbToLab({ r, g, b }) {
  const linear = [r, g, b].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const x = (linear[0] * 0.4124 + linear[1] * 0.3576 + linear[2] * 0.1805) / 0.95047;
  const y = linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
  const z = (linear[0] * 0.0193 + linear[1] * 0.1192 + linear[2] * 0.9505) / 1.08883;
  const f = (value) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  return { L: 116 * f(y) - 16, a: 500 * (f(x) - f(y)), b: 200 * (f(y) - f(z)) };
}

function deltaE76(hexA, hexB) {
  const a = rgbToLab(hexToRgb(hexA));
  const b = rgbToLab(hexToRgb(hexB));
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const [rl, gl, bl] = [r, g, b].map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
}

function contrast(hexA, hexB) {
  const [bright, dark] = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a);
  return (bright + 0.05) / (dark + 0.05);
}

// ---------------------------------------------------------------- text utils

/** 容忍 '#abc' / '#aabbcc' / '0xRRGGBB' / 'rgb(...)' / 'rgba(...)'。 */
function parseColorValue(raw) {
  const text = raw.trim();
  const hex6 = /^0x([0-9a-fA-F]{6})$/.exec(text);
  if (hex6 !== null) return normalizeHex(hex6[1], 6);
  const hash = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(text);
  if (hash !== null) return normalizeHex(hash[1], hash[1].length);
  const rgb = /^rgba?\(([^)]*)\)$/.exec(text);
  if (rgb !== null) {
    const parts = rgb[1]
      .split(/[,/\s]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    const channels = parts.slice(0, 3).map(Number);
    if (channels.length !== 3 || channels.some((value) => !Number.isFinite(value))) return null;
    return rgbToHex(channels[0], channels[1], channels[2]);
  }
  return null;
}

const JS_COLOR_RE = /0x([0-9a-fA-F]{6})\b|#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(([^)]*)\)/g;
const CSS_COLOR_RE = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|rgba?\(([^)]*)\)/g;
const CSS_VAR_DEF_RE = /--([a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}|rgba?\([^)]*\)|0x[0-9a-fA-F]{6})\s*;/g;
const CSS_VAR_USE_RE = /var\(--([a-zA-Z0-9_-]+)\)/g;

/** JS/TS 源码里的颜色字面量站点。 */
function scanJsColorSites(text, file) {
  const sites = [];
  for (const [index, line] of text.split('\n').entries()) {
    const regex = new RegExp(JS_COLOR_RE.source, JS_COLOR_RE.flags);
    for (;;) {
      const match = regex.exec(line);
      if (match === null) break;
      let hex = null;
      if (match[1] !== undefined) hex = normalizeHex(match[1], 6);
      else if (match[2] !== undefined) hex = normalizeHex(match[2], match[2].length);
      else if (match[3] !== undefined) hex = parseColorValue(`rgba(${match[3]})`);
      if (hex !== null) sites.push({ hex, file, line: index + 1, alpha: null });
    }
  }
  return sites;
}

/** CSS 片段里的颜色字面量站点（不含 var 定义里的颜色）。 */
function scanCssColorSites(text, file, offsetLine = 0) {
  const sites = [];
  for (const [index, line] of text.split('\n').entries()) {
    const remainder = line.replace(new RegExp(CSS_VAR_DEF_RE.source, CSS_VAR_DEF_RE.flags), ' ');
    const regex = new RegExp(CSS_COLOR_RE.source, CSS_COLOR_RE.flags);
    for (;;) {
      const match = regex.exec(remainder);
      if (match === null) break;
      let hex = null;
      if (match[1] !== undefined) hex = normalizeHex(match[1], match[1].length);
      else if (match[2] !== undefined) hex = parseColorValue(`rgba(${match[2]})`);
      if (hex !== null) sites.push({ hex, file, line: index + 1 + offsetLine, alpha: null });
    }
  }
  return sites;
}

// ---------------------------------------------------------------- palette.ts tokens

/** 在一份源码里静态认出的“色板绑定名”。
 *
 * 渲染层不直接读 `WORLD.x`：调用点写 `paletteFor().x`、形参 `palette: WorldPalette`
 * 的 `palette.x`、或 `const palette = theme?.palette ?? paletteFor()`。
 * 旧版只数 `WORLD.x`，把这些读点全漏了，反过来把 `moss`/`pale`/`terracotta`
 * 报成“未引用”。这里只认静态可证的两种来源：类型标注与别名声明；
 * 认不出的下标访问落到「动态引用」，不静默算作已用。
 */
function paletteBindingNames(text) {
  const names = new Set(['WORLD', 'TERRAIN_COLORS', 'TERRAIN_SPECK']);
  const typed = /(\w+)\s*:\s*(?:WorldPalette|Readonly<Record<WorldColor,\s*number>>|SettingPack\['palette'\])/g;
  for (;;) {
    const match = typed.exec(text);
    if (match === null) break;
    names.add(match[1]);
  }
  const alias = /\b(?:const|let|var)\s+(\w+)\s*=\s*([^;\n]*)/g;
  for (;;) {
    const match = alias.exec(text);
    if (match === null) break;
    if (/paletteFor\s*\(|\bworldPalette\s*\(|\.palette\b/.test(match[2])) names.add(match[1]);
  }
  // 函数参数的默认值别名：`colors: { readonly ink: number; ... } = paletteFor()`。
  // 这类写法没有 `const`，上面两条规则都覆盖不到（实测漏掉 tide-view.ts 的 4 处读点）。
  const paramAlias = /(\w+)\s*:\s*(?:\{[^}]*\}|[A-Za-z_][\w.]*(?:<[^>]*>)?)\s*=\s*(?:paletteFor|worldPalette)\s*\(\s*\)/g;
  for (;;) {
    const match = paramAlias.exec(text);
    if (match === null) break;
    names.add(match[1]);
  }
  return names;
}

function scanPaletteTokenRefs(tokens) {
  const byFullName = new Map(tokens.map((token) => [token.fullName, token]));
  const sites = [];
  const dynamicSites = [];
  const terrainTableReads = [];
  // palette.ts 内部的 TERRAIN_COLORS.grass: UI.grass 是定义别名，不算使用。
  for (const file of WORLD_FILES.filter((item) => item !== PALETTE_FILE)) {
    const text = stripLineComments(stripBlockComments(read(file)));
    const bindings = paletteBindingNames(text);
    for (const [index, line] of text.split('\n').entries()) {
      const lineNo = index + 1;
      const pushStatic = (fullName) => {
        const token = byFullName.get(fullName);
        if (token !== undefined) sites.push({ hex: token.hex, token: fullName, file, line: lineNo, alpha: null });
      };
      for (const binding of bindings) {
        // 负向前视排除“别人的 .palette”——`building.palette.trim` 是 prefab 槽位，
        // 不是 WORLD.trim 的读点；`theme?.palette.x` 这类真实读点另有表达式分支。
        const read = new RegExp(`(?<![.\\w])${binding}\\s*\\.\\s*([a-zA-Z0-9_]+)\\b`, 'g');
        const isAliasTable = binding === 'TERRAIN_COLORS' || binding === 'TERRAIN_SPECK';
        for (;;) {
          const match = read.exec(line);
          if (match === null) break;
          pushStatic(isAliasTable ? `${binding}.${match[1]}` : `WORLD.${match[1]}`);
        }
        // 动态下标：binding[expr]；字面量下标（palette['moss']）仍按静态引用算。
        const indexed = new RegExp(`(?<![.\\w])${binding}\\s*\\[([^\\]]+)\\]`, 'g');
        for (;;) {
          const match = indexed.exec(line);
          if (match === null) break;
          const expr = match[1].trim();
          const literal = /^['"]([a-zA-Z0-9_]+)['"]$/.exec(expr);
          if (literal !== null) {
            const isAliasTable = binding === 'TERRAIN_COLORS' || binding === 'TERRAIN_SPECK';
            pushStatic(isAliasTable ? `${binding}.${literal[1]}` : `WORLD.${literal[1]}`);
          } else {
            dynamicSites.push({ binding, file, line: lineNo, expr });
          }
        }
      }
      // 表达式绑定：paletteFor().x / worldPalette().x / this.palette.x
      const exprRead = /(?:paletteFor\s*\(\)|worldPalette\s*\(\)|this\s*\.\s*palette)\s*\.\s*([a-zA-Z0-9_]+)\b/g;
      for (;;) {
        const match = exprRead.exec(line);
        if (match === null) break;
        pushStatic(`WORLD.${match[1]}`);
      }
      // 地形表整表动态读：terrainFor()[terrain] / theme?.terrainColors[terrain]
      if (/terrainFor\s*\(\)\s*\[|\bterrainColors\s*\[/.test(line)) {
        terrainTableReads.push({ file, line: lineNo });
      }
    }
  }
  // 别名静态解析：读到 TERRAIN_COLORS.x 也等于读到它指向的 WORLD 槽，
  // 但**不再往 sites 里复制一份**——复制会让同一处源码被计两次 refs
  // （实测 `minimap.ts:83` 曾同时以 `TERRAIN_COLORS.farm` 与 `WORLD.farm` 出现）。
  const referencedWorld = new Set();
  for (const site of sites) {
    if (!site.token.startsWith('TERRAIN_')) continue;
    const alias = byFullName.get(site.token);
    if (alias !== undefined && alias.aliasOf !== null) referencedWorld.add(alias.aliasOf);
  }
  // 整表动态读：TERRAIN_COLORS 的每一项都被读（内容是静态别名，可解析到 WORLD 槽）。
  // 同样只记「可达」，不伪造读点数：一处整表读不是 16 处 dot 读。
  for (const read of terrainTableReads) {
    for (const token of tokens.filter((item) => item.object === 'TERRAIN_COLORS')) {
      referencedWorld.add(token.fullName);
      if (token.aliasOf !== null) referencedWorld.add(token.aliasOf);
    }
  }
  return { sites, dynamicSites, terrainTableReads, referencedWorld };
}

// ---------------------------------------------------------------- prefabs / UI / CSS

function scanPrefabSites(worldTokens) {
  const byTokenName = new Map(
    worldTokens.filter((token) => token.object === 'WORLD').map((token) => [token.name, token.hex]),
  );
  const text = read(PREFABS_FILE);
  const lines = text.split('\n');
  const idLines = new Map();
  for (const [index, line] of lines.entries()) {
    // 只认顶层 prefab（两个空格缩进），避免把 footprint/door/palette 当成 prefab。
    const match = /^  "([a-zA-Z0-9_]+)"\s*:\s*\{/.exec(line);
    if (match !== null && !idLines.has(match[1])) idLines.set(match[1], index);
  }
  const order = [...idLines.entries()].sort((a, b) => a[1] - b[1]);
  const data = JSON.parse(text);
  const sites = [];
  for (const [position, [prefabId, startLine]] of order.entries()) {
    const endLine = position + 1 < order.length ? order[position + 1][1] : lines.length;
    const paletteLine = lines.findIndex((line, index) => index >= startLine && index < endLine && line.includes('"palette"'));
    const palette = data[prefabId]?.palette;
    if (palette === undefined || paletteLine < 0) continue;
    for (const [slot, value] of Object.entries(palette)) {
      // D6-A 之后槽位是 WORLD token 名；旧值（整数 / "#rrggbb"）仍然计入。
      if (typeof value === 'string' && !value.startsWith('#')) {
        const hex = byTokenName.get(value);
        if (hex === undefined) continue; // 非法 token 由蓝图解析器报错，审计只跳过
        sites.push({ hex, prefab: prefabId, slot, token: value, file: PREFABS_FILE, line: paletteLine + 1, alpha: null });
        continue;
      }
      if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) {
        sites.push({ hex: normalizeHex(value.slice(1), 6), prefab: prefabId, slot, file: PREFABS_FILE, line: paletteLine + 1, alpha: null });
        continue;
      }
      if (!Number.isInteger(value)) continue;
      sites.push({
        hex: normalizeHex(value.toString(16).padStart(6, '0'), 6),
        prefab: prefabId,
        slot,
        file: PREFABS_FILE,
        line: paletteLine + 1,
        alpha: null,
      });
    }
  }
  return sites;
}

/**
 * 返回 UI 样式的 {file,line,text}：v2 起样式按模块拆在 `src/styles/*.css`，
 * 逐文件扫描（保留各文件自己的行号）；index.html 里若仍有 `<style>` 也照扫。
 */
function readStyleLines() {
  const out = [];
  for (const file of UI_CSS_FILES) {
    const lines = read(file).split('\n');
    for (const [index, line] of lines.entries()) {
      out.push({ file, line: index + 1, text: line.replace(/\/\*[\s\S]*?\*\//g, ' ') });
    }
  }
  const htmlLines = read(HTML_FILE).split('\n');
  let inStyle = false;
  for (const [index, line] of htmlLines.entries()) {
    if (!inStyle && /<style[^>]*>/.test(line)) inStyle = true;
    if (inStyle) out.push({ file: HTML_FILE, line: index + 1, text: line.replace(/\/\*[\s\S]*?\*\//g, ' ') });
    if (inStyle && /<\/style>/.test(line)) inStyle = false;
  }
  return out;
}

function scanUiCss() {
  const styles = readStyleLines();
  const defs = [];
  const vars = new Map();
  for (const item of styles) {
    const regex = new RegExp(CSS_VAR_DEF_RE.source, CSS_VAR_DEF_RE.flags);
    for (;;) {
      const match = regex.exec(item.text);
      if (match === null) break;
      const hex = parseColorValue(match[2]);
      if (hex === null) continue;
      defs.push({ hex, name: `--${match[1]}`, file: item.file, line: item.line });
      vars.set(match[1], hex);
    }
  }
  const refs = [];
  for (const item of styles) {
    const literalSites = scanCssColorSites(item.text, item.file, item.line - 1);
    for (const site of literalSites) refs.push({ ...site, kind: 'literal' });
    const useRegex = new RegExp(CSS_VAR_USE_RE.source, CSS_VAR_USE_RE.flags);
    for (;;) {
      const match = useRegex.exec(item.text);
      if (match === null) break;
      const hex = vars.get(match[1]);
      if (hex === undefined) continue;
      refs.push({ hex, varName: `--${match[1]}`, file: item.file, line: item.line, alpha: null, kind: 'css-var-use' });
    }
  }
  // index.html 的内联 style=""（当前没有，保留扫描口）。
  for (const [index, line] of read(HTML_FILE).split('\n').entries()) {
    if (!/style\s*=/.test(line)) continue;
    for (const site of scanCssColorSites(line, HTML_FILE, index)) refs.push({ ...site, kind: 'literal' });
  }
  return { refs, defs };
}

function scanUiTs() {
  const refs = [];
  for (const file of UI_TS_FILES) {
    const text = stripLineComments(stripBlockComments(read(file)));
    for (const site of scanJsColorSites(text, file)) refs.push({ ...site, kind: 'literal' });
  }
  return refs;
}

// ---------------------------------------------------------------- aggregate

const parsedPalette = parsePaletteTokens(read(PALETTE_FILE), { file: PALETTE_FILE });
const paletteTokens = parsedPalette.tokens;
const droppedPaletteTokens = parsedPalette.dropped;
const paletteRefs = scanPaletteTokenRefs(paletteTokens);
const prefabSites = scanPrefabSites(paletteTokens);
const uiCss = scanUiCss();
const uiTs = scanUiTs();

const colors = new Map();
function bucket(hex) {
  if (!colors.has(hex)) {
    colors.set(hex, { hex, world: { refs: [], defs: [] }, ui: { refs: [], defs: [] } });
  }
  return colors.get(hex);
}

for (const file of WORLD_FILES.filter((item) => item !== PALETTE_FILE)) {
  const text = stripLineComments(stripBlockComments(read(file)));
  for (const site of scanJsColorSites(text, file)) bucket(site.hex).world.refs.push({ ...site, kind: 'literal' });
}
for (const token of paletteTokens) {
  bucket(token.hex).world.defs.push({
    kind: 'palette-token',
    token: token.fullName,
    file: token.file,
    line: token.line,
  });
}
for (const site of paletteRefs.sites) bucket(site.hex).world.refs.push({ ...site, kind: 'palette-ref' });
for (const site of prefabSites) bucket(site.hex).world.refs.push({ ...site, kind: 'prefab-slot' });

for (const site of uiCss.refs) bucket(site.hex).ui.refs.push(site);
for (const def of uiCss.defs) bucket(def.hex).ui.defs.push({ ...def, kind: 'css-var-def' });
for (const site of uiTs) bucket(site.hex).ui.refs.push(site);

const worldColors = [...colors.values()].filter(
  (color) => color.world.refs.length > 0 || color.world.defs.length > 0,
);
const uiColors = [...colors.values()].filter((color) => color.ui.refs.length > 0 || color.ui.defs.length > 0);
const sharedColors = worldColors.filter((color) => uiColors.some((other) => other.hex === color.hex));
const unionColors = [...colors.values()].filter(
  (color) => worldColors.includes(color) || uiColors.includes(color),
);

const sortByRefs = (list, layer) =>
  [...list].sort((a, b) => b[layer].refs.length - a[layer].refs.length || a.hex.localeCompare(b.hex));

function nearestProposed(hex, layer) {
  const list = layer === 'world' ? PROPOSED_WORLD : PROPOSED_UI;
  let best = null;
  for (const item of list) {
    const distance = deltaE76(hex, item.hex);
    if (best === null || distance < best.distance) best = { ...item, distance };
  }
  return best;
}

function suggestionFor(distance) {
  if (distance < 4) return '近似等价：改引用/换色值即可';
  if (distance < 12) return '需微调并重验轮廓';
  return '需重画或改材质';
}

function summarizeOut(list) {
  const summary = { equivalent: 0, adjust: 0, repaint: 0 };
  for (const item of list) {
    if (item.suggestion.startsWith('近似等价')) summary.equivalent += 1;
    else if (item.suggestion.startsWith('需微调')) summary.adjust += 1;
    else summary.repaint += 1;
  }
  return summary;
}

function proposedRows(layer) {
  const proposal = layer === 'world' ? PROPOSED_WORLD : PROPOSED_UI;
  return proposal.map((item) => {
    const color = colors.get(item.hex);
    const refs = color?.[layer]?.refs ?? [];
    const defs = color?.[layer]?.defs ?? [];
    const otherLayer = layer === 'world' ? 'ui' : 'world';
    const other = color?.[otherLayer];
    return {
      ...item,
      refs: refs.length,
      defs: defs.length,
      shared: (other?.refs.length ?? 0) + (other?.defs.length ?? 0) > 0,
      luminance: luminance(item.hex),
      samples: refs.slice(0, 3),
      reserved: refs.length === 0,
    };
  });
}

function outOfBudget(layer) {
  const proposal = new Set(layer === 'world' ? PROPOSED_WORLD_HEX : PROPOSED_UI_HEX);
  const list = layer === 'world' ? worldColors : uiColors;
  return list
    .filter((color) => !proposal.has(color.hex))
    .map((color) => {
      const refs = color[layer].refs;
      const nearest = nearestProposed(color.hex, layer);
      return {
        hex: color.hex,
        refs: refs.length,
        defs: color[layer].defs.length,
        luminance: luminance(color.hex),
        nearest,
        suggestion: suggestionFor(nearest.distance),
        // 只有定义没有引用的色（如 UI.street）也要能定位到文件:行号。
        sites: (refs.length > 0 ? refs : color[layer].defs).slice(0, 4),
      };
    })
    .sort((a, b) => b.refs - a.refs || a.hex.localeCompare(b.hex));
}

function fileLiteralStats() {  const rows = [];
  for (const file of WORLD_FILES) {
    const text = stripLineComments(stripBlockComments(read(file)));
    const sites = scanJsColorSites(text, file);
    rows.push({
      file,
      layer: 'world',
      kind: file === PALETTE_FILE ? 'palette 定义' : 'canvas 字面量',
      occurrences: sites.length,
      unique: new Set(sites.map((site) => site.hex)).size,
      hexes: [...new Set(sites.map((site) => site.hex))],
    });
  }
  rows.push({
    file: PREFABS_FILE,
    layer: 'world',
    kind: 'prefab palette 槽位',
    occurrences: prefabSites.length,
    unique: new Set(prefabSites.map((site) => site.hex)).size,
    hexes: [...new Set(prefabSites.map((site) => site.hex))],
  });
  // 手算口径：CSS 字面量“含”变量定义，便于和源码肉眼计数对齐。
  const uiSites = [];
  for (const item of readStyleLines()) {
    const regex = new RegExp(CSS_COLOR_RE.source, CSS_COLOR_RE.flags);
    for (;;) {
      const match = regex.exec(item.text);
      if (match === null) break;
      let hex = null;
      if (match[1] !== undefined) hex = normalizeHex(match[1], match[1].length);
      else if (match[2] !== undefined) hex = parseColorValue(`rgba(${match[2]})`);
      if (hex !== null) uiSites.push({ hex, line: item.line });
    }
  }
  rows.push({
    file: 'src/styles/*.css',
    layer: 'ui',
    kind: 'CSS 字面量/变量（含 var 定义）',
    occurrences: uiSites.length,
    unique: new Set(uiSites.map((site) => site.hex)).size,
    hexes: [...new Set(uiSites.map((site) => site.hex))],
  });
  return rows;
}

// 读点分三类：静态可证的引用 / 只能靠动态下标到达 / 无任何读点。
// 动态下标（palette[primary]、palette[look.cloak] 等）能到达任意 WORLD 槽，
// 所以未被静态引用的槽一律进「动态引用」，不算「已用」也不算「未引用」。
const staticTokenNames = new Set([
  ...paletteRefs.sites.map((site) => site.token),
  ...paletteRefs.referencedWorld,
]);
const hasDynamicIndex = paletteRefs.dynamicSites.length > 0;
const worldTokens = paletteTokens.filter((token) => token.object === 'WORLD');
const unreferencedWorld = worldTokens
  .filter((token) => !staticTokenNames.has(token.fullName))
  .map((token) => token.fullName);
const dynamicWorldTokens = hasDynamicIndex ? unreferencedWorld : [];
const unusedWorldTokens = hasDynamicIndex ? [] : unreferencedWorld;
const unusedAliasTokens = paletteTokens
  .filter((token) => token.object !== 'WORLD')
  .filter((token) => !staticTokenNames.has(token.fullName))
  .map((token) => token.fullName);
const unusedTokens = [...unusedWorldTokens, ...unusedAliasTokens];

const report = {
  root: ROOT,
  budget: BUDGET,
  layers: {
    baseline: '?art=0（逻辑兜底层：严格 24 色世界调色板 + 9 色 UI Token、零外部图片请求）',
    presentation: '?art=1（表现层：全色域像素图集、WebGL 光照与混合色调，放行）',
    released: [ART1_DIR, FX_AMBIENT_DIR, ...ATLAS_DIRS],
    art1Exists: existsSync(path.join(ROOT, ART1_DIR)),
  },
  counts: {
    world: worldColors.length,
    ui: uiColors.length,
    shared: sharedColors.length,
    union: unionColors.length,
    worldRefs: worldColors.reduce((sum, color) => sum + color.world.refs.length, 0),
    uiRefs: uiColors.reduce((sum, color) => sum + color.ui.refs.length, 0),
    overBudgetWorld: Math.max(0, worldColors.length - BUDGET.world),
    overBudgetUi: Math.max(0, uiColors.length - BUDGET.ui),
    droppedTokens: droppedPaletteTokens.length,
  },
  shared: sharedColors.map((color) => color.hex).sort(),
  topWorld: sortByRefs(worldColors, 'world').slice(0, 24).map((color) => ({
    hex: color.hex,
    refs: color.world.refs.length,
    sites: color.world.refs.slice(0, 4),
    tokens: color.world.defs
      .filter((def) => def.kind === 'palette-token')
      .map((def) => def.token.replace(/^WORLD\./, '')),
  })),
  topUi: sortByRefs(uiColors, 'ui').slice(0, 10).map((color) => ({
    hex: color.hex,
    refs: color.ui.refs.length,
    sites: color.ui.refs.slice(0, 4),
    vars: color.ui.defs.filter((def) => def.kind === 'css-var-def').map((def) => def.name),
  })),
  unusedTokens,
  unusedWorldTokens,
  unusedAliasTokens,
  droppedTokens: droppedPaletteTokens,
  dynamicWorldTokens,
  dynamicReadSites: paletteRefs.dynamicSites,
  proposedWorld: proposedRows('world'),
  proposedUi: proposedRows('ui'),
  outWorld: outOfBudget('world'),
  outUi: outOfBudget('ui'),
  outSummary: {
    world: summarizeOut(outOfBudget('world')),
    ui: summarizeOut(outOfBudget('ui')),
  },
  files: fileLiteralStats(),
  contrast: {
    'outline/grass': contrast('#14110d', '#2d3b2e'),
    'cloak/grass': contrast('#30506b', '#2d3b2e'),
    'cloakShade/grass': contrast('#223a4d', '#2d3b2e'),
    'skin/grass': contrast('#e0b48c', '#2d3b2e'),
    'scarf/grass': contrast('#c06a3e', '#2d3b2e'),
    'amber/grass': contrast('#e3a13c', '#2d3b2e'),
    'smoke/night': contrast('#d8dad3', '#14110d'),
    'paper/ink': contrast('#e8e2d2', '#24211b'),
    'line/base': contrast('#666a62', '#0c0f0d'),
    'line/panel': contrast('#666a62', '#171b18'),
    'faintLine/base': contrast('#2b322c', '#0c0f0d'),
    'faintLine/panel': contrast('#2b322c', '#171b18'),
    'amber/panel': contrast('#e3a13c', '#171b18'),
    'dim/panel': contrast('#8e968c', '#171b18'),
    'paper/panel': contrast('#e8e2d2', '#171b18'),
  },
};

// ---------------------------------------------------------------- output

const useJson = process.argv.includes('--json');
const useMarkdown = process.argv.includes('--md');
const strict = process.argv.includes('--strict');

function fmtSite(site) {
  if (site.prefab !== undefined) {
    const detail = site.token !== undefined ? `${site.slot}=${site.token}` : site.slot;
    return `${site.file}:${site.line} (${site.prefab}.${detail})`;
  }
  if (site.token !== undefined) return `${site.file}:${site.line} (${site.token})`;
  if (site.varName !== undefined) return `${site.file}:${site.line} (${site.varName})`;
  return `${site.file}:${site.line}`;
}

function cell(value) {
  return String(value).replaceAll('|', '\\|');
}

function renderMarkdown(data) {
  const lines = [];
  const siteList = (sites) => sites.map((site) => fmtSite(site)).join('<br>');
  lines.push('# 调色板审计（只报告）', '');
  lines.push(`- 根目录：\`${data.root}\``);
  lines.push(`- 口径：只统计源码源色值；不模拟运行时 alpha/光照叠加；世界层与 UI 层分开。`);
  lines.push(`- 分层：${data.layers.baseline}；${data.layers.presentation}。`);
  lines.push(`- 放行：${data.layers.released.join('、')}（?art=1 表现层，不计入统计；\`${ART1_DIR}\` 当前${data.layers.art1Exists ? '存在' : '未建'}）。`);
  lines.push(`- 预算：世界 ${data.budget.world} 色 / UI ${data.budget.ui} 色。`);
  lines.push('');
  lines.push('## 计数');
  lines.push('');
  lines.push('| 层 | 唯一色 | 引用站点 | 预算 | 超出 |');
  lines.push('|---|---:|---:|---:|---:|');
  lines.push(`| 世界层 | ${data.counts.world} | ${data.counts.worldRefs} | ${data.budget.world} | ${data.counts.overBudgetWorld} |`);
  lines.push(`| UI 层 | ${data.counts.ui} | ${data.counts.uiRefs} | ${data.budget.ui} | ${data.counts.overBudgetUi} |`);
  lines.push('');
  lines.push(`- 共享色 ${data.counts.shared}：${data.shared.join(', ') || '无'}`);
  lines.push(`- 两层并集：${data.counts.union} 色`);
  lines.push(`- 越界收敛预估：世界层 近似等价 ${data.outSummary.world.equivalent} / 微调 ${data.outSummary.world.adjust} / 重画 ${data.outSummary.world.repaint}；UI 层 近似等价 ${data.outSummary.ui.equivalent} / 微调 ${data.outSummary.ui.adjust} / 重画 ${data.outSummary.ui.repaint}`);
  lines.push('');
  if (data.droppedTokens.length > 0) {
    lines.push('## 解析失败的 palette token');
    lines.push('');
    lines.push(`被丢弃 ${data.droppedTokens.length} 条（形状不符或别名指向不存在的槽）：`);
    lines.push('');
    lines.push('| 符号名 | 原始值 | 原因 |');
    lines.push('|---|---|---|');
    for (const item of data.droppedTokens) {
      lines.push(`| ${cell(item.fullName)} | ${cell(item.raw || '—')} | ${cell(item.reason)} |`);
    }
    lines.push('');
  }
  lines.push('## 世界层 Top（按使用次数）');
  lines.push('');
  lines.push('| # | 色值 | 使用次数 | token | 站点（前 4） |');
  lines.push('|---:|---|---:|---|---|');
  data.topWorld.forEach((item, index) => {
    lines.push(`| ${index + 1} | ${item.hex} | ${item.refs} | ${item.tokens.join('/')} | ${siteList(item.sites)} |`);
  });
  lines.push('');
  lines.push('## UI 层 Top（按使用次数）');
  lines.push('');
  lines.push('| # | 色值 | 使用次数 | CSS 变量 | 站点（前 4） |');
  lines.push('|---:|---|---:|---|---|');
  data.topUi.forEach((item, index) => {
    lines.push(`| ${index + 1} | ${item.hex} | ${item.refs} | ${item.vars.join('/')} | ${siteList(item.sites)} |`);
  });
  lines.push('');
  lines.push('## 越界色：世界层（不在提案 24 色内）');
  lines.push('');
  lines.push('| 色值 | 使用 | L | 最近提案色 | ΔE76 | 建议 | 文件:行号 |');
  lines.push('|---|---:|---:|---|---:|---|---|');
  for (const item of data.outWorld) {
    lines.push(`| ${item.hex} | ${item.refs} | ${(item.luminance * 100).toFixed(1)}% | ${item.nearest.hex} | ${item.nearest.distance.toFixed(1)} | ${item.suggestion} | ${siteList(item.sites)} |`);
  }
  lines.push('');
  lines.push('## 越界色：UI 层（不在提案 9 色内）');
  lines.push('');
  lines.push('| 色值 | 使用 | L | 最近提案色 | ΔE76 | 建议 | 文件:行号 |');
  lines.push('|---|---:|---:|---|---:|---|---|');
  for (const item of data.outUi) {
    lines.push(`| ${item.hex} | ${item.refs} | ${(item.luminance * 100).toFixed(1)}% | ${item.nearest.hex} | ${item.nearest.distance.toFixed(1)} | ${item.suggestion} | ${siteList(item.sites)} |`);
  }
  lines.push('');
  lines.push('## 提案 24 色世界');
  lines.push('');
  lines.push('| 色值 | 语义 | 当前使用 | L | 备注 |');
  lines.push('|---|---|---:|---:|---|');
  for (const item of data.proposedWorld) {
    lines.push(`| ${item.hex} | ${item.role} | ${item.refs} | ${(item.luminance * 100).toFixed(1)}% | ${[item.shared ? '与 UI 共享' : '', item.reserved ? '当前未引用/保留槽' : ''].filter(Boolean).join('；')} |`);
  }
  lines.push('');
  lines.push('## 提案 9 色 UI');
  lines.push('');
  lines.push('| 色值 | 语义 | 当前使用 | L | 备注 |');
  lines.push('|---|---|---:|---:|---|');
  for (const item of data.proposedUi) {
    lines.push(`| ${item.hex} | ${item.role} | ${item.refs} | ${(item.luminance * 100).toFixed(1)}% | ${[item.shared ? '与世界共享' : '', item.reserved ? '当前未引用/保留槽' : ''].filter(Boolean).join('；')} |`);
  }
  lines.push('');
  lines.push('## 每文件字面量统计（手算核对口径）');
  lines.push('');
  lines.push('| 文件 | 层 | 口径 | 出现次数 | 唯一色 |');
  lines.push('|---|---|---|---:|---:|');
  for (const row of data.files) {
    lines.push(`| ${row.file} | ${row.layer} | ${row.kind} | ${row.occurrences} | ${row.unique} |`);
  }
  lines.push('');
  lines.push('## 提案关键对比度（WCAG 比值）');
  lines.push('');
  lines.push('| 对比对 | 比值 |');
  lines.push('|---|---:|');
  for (const [name, value] of Object.entries(data.contrast)) {
    lines.push(`| ${name} | ${value.toFixed(2)}:1 |`);
  }
  lines.push('');
  lines.push('## 复跑');
  lines.push('');
  lines.push('```bash');
  lines.push('cd pixel-world');
  lines.push('node scripts/audit-palette.mjs          # 人读');
  lines.push('node scripts/audit-palette.mjs --json   # 机器可读');
  lines.push('node scripts/audit-palette.mjs --md     # 本 Markdown');
  lines.push('node scripts/audit-palette.mjs --strict # 超预算时退出码 1（已启用；默认不阻断）');
  lines.push('```');
  return `${lines.join('\n')}\n`;
}

if (useJson) {
  console.log(JSON.stringify(report, null, 2));
} else if (useMarkdown) {
  console.log(renderMarkdown(report));
} else {
  console.log('调色板审计（只报告，不阻断）');
  console.log(`根目录：${report.root}`);
  console.log(`口径：只统计源码源色值；不模拟运行时 alpha/光照叠加；世界层与 UI 层分开。`);
  console.log(`分层：${report.layers.baseline}；${report.layers.presentation}。`);
  console.log(`放行：${report.layers.released.join('、')}（?art=1 表现层，不计入统计；${ART1_DIR} 当前${report.layers.art1Exists ? '存在' : '未建'}）。`);
  console.log('');
  console.log('## 计数');
  console.log(`世界层唯一色：${report.counts.world}（引用 ${report.counts.worldRefs} 处）  预算 ${BUDGET.world}，超出 ${report.counts.overBudgetWorld}`);
  console.log(`UI 层唯一色：${report.counts.ui}（引用 ${report.counts.uiRefs} 处）  预算 ${BUDGET.ui}，超出 ${report.counts.overBudgetUi}`);
  console.log(`共享色：${report.counts.shared}（${report.shared.join(', ') || '无'}）`);
  console.log(`两层并集唯一色：${report.counts.union}`);
  console.log('');
  if (report.droppedTokens.length > 0) {
    console.log(`## 解析失败的 palette token（被丢弃 ${report.droppedTokens.length} 条）`);
    for (const item of report.droppedTokens) {
      console.log(`    ${item.fullName}  raw=${item.raw || '—'}  ${item.reason}`);
    }
    console.log('');
  }
  console.log('## 世界层 Top（按使用次数）');
  for (const item of report.topWorld) {
    console.log(`${item.hex}  refs=${item.refs}  ${item.tokens.join('/')}`);
    for (const site of item.sites) console.log(`    ${fmtSite(site)}`);
  }
  console.log('');
  console.log('## UI 层 Top');
  for (const item of report.topUi) {
    console.log(`${item.hex}  refs=${item.refs}  ${item.vars.join('/')}`);
    for (const site of item.sites) console.log(`    ${fmtSite(site)}`);
  }
  console.log('');
  console.log('## 世界层越界色（不在提案 24 色内）');
  for (const item of report.outWorld) {
    console.log(`${item.hex}  refs=${item.refs}  → 最近 ${item.nearest.hex} ΔE=${item.nearest.distance.toFixed(1)}  ${item.suggestion}`);
    for (const site of item.sites) console.log(`    ${fmtSite(site)}`);
  }
  console.log('');
  console.log('## UI 层越界色（不在提案 9 色内）');
  for (const item of report.outUi) {
    console.log(`${item.hex}  refs=${item.refs}  → 最近 ${item.nearest.hex} ΔE=${item.nearest.distance.toFixed(1)}  ${item.suggestion}`);
    for (const site of item.sites) console.log(`    ${fmtSite(site)}`);
  }
  console.log('');
  console.log('## 提案 24 色世界');
  for (const item of report.proposedWorld) {
    console.log(`${item.hex}  refs=${item.refs}  L=${(item.luminance * 100).toFixed(1)}%  ${item.role}${item.shared ? ' [与 UI 共享]' : ''}${item.reserved ? ' [当前未引用，保留槽]' : ''}`);
  }
  console.log('');
  console.log('## 提案 9 色 UI');
  for (const item of report.proposedUi) {
    console.log(`${item.hex}  refs=${item.refs}  L=${(item.luminance * 100).toFixed(1)}%  ${item.role}${item.shared ? ' [与世界共享]' : ''}${item.reserved ? ' [当前未引用，保留槽]' : ''}`);
  }
  console.log('');
  console.log('## palette.ts 读点状态');
  const staticWorld = worldTokens.filter((token) => staticTokenNames.has(token.fullName)).length;
  console.log(`静态可证引用（WORLD 槽）：${staticWorld} / ${worldTokens.length}`);
  console.log(`动态引用（静态不可判定）：${report.dynamicWorldTokens.join(', ') || '无'}`);
  console.log(`未引用（无任何读点）：${report.unusedTokens.join(', ') || '无'}`);
  if (report.dynamicReadSites.length > 0) {
    console.log(`动态读点示例：`);
    for (const site of report.dynamicReadSites.slice(0, 6)) {
      console.log(`    ${site.file}:${site.line}  ${site.binding}[${site.expr}]`);
    }
  }
  if (process.argv.includes('--sites')) {
    console.log('');
    console.log('## 读点明细（--sites；只列真实语法读点，不含别名派生）');
    const grouped = new Map();
    for (const site of paletteRefs.sites) {
      if (!grouped.has(site.token)) grouped.set(site.token, []);
      grouped.get(site.token).push(site);
    }
    for (const [token, list] of [...grouped.entries()].sort((a, b) => b[1].length - a[1].length)) {
      console.log(`${token}  ${list.length}`);
      for (const site of list) {
        console.log(`    ${site.file}:${site.line}${site.alpha === null ? '' : `  alpha=${site.alpha}`}`);
      }
    }
  }
  console.log('');
  console.log('## 每文件字面量统计（手算核对口径）');
  console.log('file\tlayer\toccurrences\tunique');
  for (const row of report.files) console.log(`${row.file}\t${row.layer}\t${row.occurrences}\t${row.unique}`);
  console.log('');
  console.log('## 提案关键对比度（WCAG 比值，仅作可读性初判依据）');
  for (const [name, value] of Object.entries(report.contrast)) console.log(`${name}: ${value.toFixed(2)}:1`);
  console.log('');
  console.log('提示：--json 输出机器可读结果；--strict 在超预算或丢弃 token 时退出码 1（已启用；默认仍返回 0）。');
}

if (
  strict &&
  (report.counts.overBudgetWorld > 0 ||
    report.counts.overBudgetUi > 0 ||
    report.counts.droppedTokens > 0)
) {
  process.exitCode = 1;
}
