---
version: 1.0
name: ZCode 报告体（Report Editorial）
description: 一套「印刷调查报告」气质的浅色编辑式设计系统。暖纸底 + 油墨近黑、罗马衬线展示字、直角零圆角、细线分隔、单一信号红承担全部强调。字号与行高按中文（CJK）阅读重新配平，而非照搬拉丁排版参数。

colors:
  paper: "oklch(97.4% 0.008 85)"
  paper-2: "oklch(94.8% 0.010 84)"
  paper-3: "oklch(91.6% 0.012 84)"
  rule: "oklch(85% 0.012 82)"
  rule-strong: "oklch(70% 0.014 78)"
  ink: "oklch(19% 0.012 60)"
  ink-soft: "oklch(31% 0.011 62)"
  muted: "oklch(43% 0.012 68)"
  faint: "oklch(47% 0.011 72)"
  accent: "oklch(51% 0.185 27)"
  accent-ink: "oklch(43% 0.170 27)"
  focus: "oklch(43% 0.190 27)"

typography:
  display:
    fontFamily: Noto Serif SC
    fontSize: 72px
    fontWeight: 900
    lineHeight: 1.12
    letterSpacing: -0.01em
  h2:
    fontFamily: Noto Serif SC
    fontSize: 38px
    fontWeight: 700
    lineHeight: 1.24
    letterSpacing: 0
  quote:
    fontFamily: Noto Serif SC
    fontSize: 26px
    fontWeight: 700
    lineHeight: 1.62–1.70
  lead:
    fontFamily: Noto Sans SC
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.85
  body:
    fontFamily: Noto Sans SC
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.80
  small:
    fontFamily: Noto Sans SC
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.75
  meta:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 400
    letterSpacing: 0.06–0.14em
  num:
    fontFamily: JetBrains Mono
    fontSize: 56px
    fontWeight: 700
    letterSpacing: -0.02em
    fontVariantNumeric: tabular-nums
---

# ZCode 报告体

## 立场

这份 deck 要解决的问题不是「不够炫」，而是**太像 AI 生成的**。因此本系统把三条禁令写在最前面：

1. **不出现任何渐变。** 尤其禁止紫→青、紫→蓝、橙→粉这类三色渐变文字。
2. **不出现玻璃拟态与发光。** 半透明卡片 + 背景光晕 + `box-shadow` 彩光是同一套模板的三种表现。
3. **不出现 emoji 当图标。** 用编号、细线、字号层级承载结构；需要图形时手写 SVG。

替代方案不是「更朴素的炫」，而是换一套**可验证的传统**：印刷品的排版秩序。它的可信度来自几百年的排版实践，而不是流行样式。

## 色彩

- **纸张带暖。** `paper` 不是纯白，而是带 +85° 色相微染的暖纸白——纯白在屏幕上偏冷、偏「界面」。
- **油墨不是黑。** `ink` 用 19% 明度 + 暖色相微染，避免纯黑的生硬。
- **中性色随强调色走。** 全部中性色都带同一色相族的微量 chroma（0.008–0.014），所以暖纸与暖灰是一家人。
- **单一强调色：信号红。** 全篇只有一支色笔。它出现在：标签方块的填充、编号、时间线枢轴节点、进度条、链接下划线、焦点环。**覆盖面积 ≤3%**。
- **两级红分工。** `accent`（51% 明度）用于线段、方块、大字号；`accent-ink`（43% 明度）用于小字号文本，保证 ≥4.5:1 对比度。

### 对比度实测（WCAG 2.1）

| 组合 | 比值 | 门槛 |
|---|---|---|
| ink / paper | 15.6:1 | 7:1 ✅ |
| muted / paper | 7.4:1 | 4.5:1 ✅ |
| faint / paper | 6.3:1 | 4.5:1 ✅ |
| accent-ink / paper | 7.2:1 | 4.5:1 ✅ |
| accent / paper（仅用于大字号与线段） | 5.5:1 | 3:1 ✅ |

## 字体

**2 + 1 规则**：展示字 + 正文字 + 一支离群字，三支封顶。

| 角色 | 字体 | 用途 |
|---|---|---|
| 展示 | 思源宋体 Noto Serif SC（700 / 900） | 大标题、引文、结语、结论句 |
| 正文 | 思源黑体 Noto Sans SC（400 / 700） | 正文、说明、标签 |
| 离群 | JetBrains Mono（400 / 700） | 元数据、日期、数字、署名、来源 |

- 离群字**只承担两类角色**：元数据行 + 数字。不用于按钮标签，不用于正文。
- 拉丁/等宽字体不含汉字，中文在等宽元素内自动回落到正文黑体——这是有意的分工，不是缺字。
- 字体**按用字子集化后内嵌**（641 字 → 450 KB），任何设备同一套字形。

### 中文排版的四条配平

照搬拉丁排版参数是中文 deck 变丑的主因，本系统做了四处修正：

1. **行高加大**：正文 1.80、引言 1.85，而拉丁常规是 1.5–1.65。汉字是满格方形字面，需要更多呼吸。
2. **字距归零**：中文不使用负字距（`letter-spacing: 0`）；负字距只给等宽的拉丁数字（-0.02em）。
3. **行长按字算**：正文行宽 `44rem`（约 40–44 个汉字），落在中文舒适区 30–45 字内；不用外文的 65ch（在 CJK 字体下 `ch` 会严重偏窄）。
4. **标点全角**：中文语境一律全角标点，引号用直角引号「」；数字与拉丁保持半角，中英文之间留空格。

## 版式与结构

- **直角零圆角。** `--radius: 0px`，全篇没有一条 `border-radius`。这是本系统最省力的辨识度来源。
- **细线优先。** 分隔靠 1px 细线（`rule` / `rule-strong`），不靠卡片阴影。全篇零 `box-shadow`。
- **零投影升维。** 层级只用字号、字重、留白三种手段表达。
- **刻意不对称。** 封面左偏 96px 内边距；7:5 与 6:6 双栏；时间线五列宽度不均（枢轴列最宽）；底部小结用 `margin-top: auto` 顶到底部，让每页留白节奏不等。
- **每页一种结构。** 十页分别使用：巨字封面、规格表、横向步骤时间线、编号条目表、带边注引文、宽松编号陈述、主引文 + 紧凑引文列表、横向谱系、数字条 + 对照带、要点 + 结语。**没有任何两页共用同一版式**——这正是原版最缺的东西（原版十页都是「眉标 + 大标题 + 等分卡片」）。

## 组件与交互

- **可点击条目一律单行**，不换行；空间不足时收起整行，而不是折行标签。
- **焦点环**：`2px` 实心 `focus` 色 + `2px` offset，立即出现，**不做动画**。
- **按钮八态**：默认 / 悬停 / 焦点 / 按下 / 禁用（首页的「上一页」、末页的「下一页」真实触发禁用态）。
- **动效只动 `opacity` 与 `transform`**，时长 ≤420ms，使用三条命名缓动；首屏逐项上浮的错峰间隔 70ms。
- **`prefers-reduced-motion: reduce`** 下取消全部动画，内容直接可见。

## 响应式

两种模式，由媒体查询切换（不靠 JS 判断设备）：

- **舞台模式**（≥60rem 且非竖屏）：1280×720 舞台用 `transform: scale()` 等比适配视口，左侧页码轨道 + 底部元数据条常驻。
- **文档模式**（<60rem 或竖屏且 <72rem）：舞台取消缩放，十页变为纵向滚动文档，字号重新给值（正文 16px 不缩水），顶部出现粘性页码条。

八档宽度（320 / 375 / 414 / 768 / 1024 / 1280 / 1440 / 1920）均验证可正常渲染，桌面舞台模式无横向滚动。窄屏文档模式保留横向滚动：极窄宽度下将舞台压到视口宽会触发 Chromium 布局死循环，详见 README「已知问题」。

## Do & Don't

**Do**

- 新增内容时优先复用既有结构原型，而不是新造一个卡片网格。
- 需要强调时先问「能不能用字号和留白解决」，再用信号红。
- 改完文案后重跑 `python3 build/build.py`。

**Don't**

- 不要加渐变、阴影、圆角、emoji 图标、发光。
- 不要把信号红用于大面积填充或第二个语义色（本系统只有一个强调色）。
- 不要在同一个元素上叠两套强调手段（字号 + 颜色 + 底纹）。

## 来源与致谢

- 版式结构借鉴 Wired 的编辑式设计语言（严格黑白油墨、细线分隔、直角、高对比衬线展示字）与 Replicate 的暖纸展示字处理；只借结构与体系，不复刻商标、logo 与专属字体。
- 参考站点检索来自 Awwwards 获奖作品库（编辑式叙事与数据可视化门类）。
- 反 slop 规则集来自 Hallmark（结构多样性、锁定 token、排印纯度、58 项闸门）。

## Exports

### tokens.css

见仓库根目录 [tokens.css](tokens.css)。

### DTCG tokens.json

```json
{
  "color": {
    "paper":      { "$type": "color", "$value": "oklch(97.4% 0.008 85)" },
    "paper-2":    { "$type": "color", "$value": "oklch(94.8% 0.010 84)" },
    "rule":       { "$type": "color", "$value": "oklch(85% 0.012 82)" },
    "rule-strong":{ "$type": "color", "$value": "oklch(70% 0.014 78)" },
    "ink":        { "$type": "color", "$value": "oklch(19% 0.012 60)" },
    "ink-soft":   { "$type": "color", "$value": "oklch(31% 0.011 62)" },
    "muted":      { "$type": "color", "$value": "oklch(43% 0.012 68)" },
    "faint":      { "$type": "color", "$value": "oklch(47% 0.011 72)" },
    "accent":     { "$type": "color", "$value": "oklch(51% 0.185 27)" },
    "accent-ink": { "$type": "color", "$value": "oklch(43% 0.170 27)" },
    "focus":      { "$type": "color", "$value": "oklch(43% 0.190 27)" }
  },
  "font": {
    "display": { "$type": "fontFamily", "$value": ["Noto Serif SC", "serif"] },
    "body":    { "$type": "fontFamily", "$value": ["Noto Sans SC", "sans-serif"] },
    "outlier": { "$type": "fontFamily", "$value": ["JetBrains Mono", "monospace"] }
  },
  "space": {
    "sm": { "$type": "dimension", "$value": "0.75rem" },
    "md": { "$type": "dimension", "$value": "1rem" },
    "lg": { "$type": "dimension", "$value": "1.5rem" },
    "xl": { "$type": "dimension", "$value": "2.5rem" },
    "2xl":{ "$type": "dimension", "$value": "4rem" }
  },
  "radius": { "base": { "$type": "dimension", "$value": "0px" } }
}
```

### Tailwind v4 `@theme`

```css
@theme {
  --color-paper: oklch(97.4% 0.008 85);
  --color-paper-2: oklch(94.8% 0.010 84);
  --color-rule: oklch(85% 0.012 82);
  --color-rule-strong: oklch(70% 0.014 78);
  --color-ink: oklch(19% 0.012 60);
  --color-ink-soft: oklch(31% 0.011 62);
  --color-muted: oklch(43% 0.012 68);
  --color-faint: oklch(47% 0.011 72);
  --color-accent: oklch(51% 0.185 27);
  --color-accent-ink: oklch(43% 0.170 27);
  --font-display: "Noto Serif SC", serif;
  --font-body: "Noto Sans SC", sans-serif;
  --font-mono: "JetBrains Mono", monospace;
  --radius-none: 0px;
}
```

### shadcn/ui CSS 变量

```css
:root {
  --background: oklch(97.4% 0.008 85);
  --foreground: oklch(19% 0.012 60);
  --card: oklch(94.8% 0.010 84);
  --card-foreground: oklch(19% 0.012 60);
  --muted: oklch(94.8% 0.010 84);
  --muted-foreground: oklch(43% 0.012 68);
  --border: oklch(85% 0.012 82);
  --input: oklch(85% 0.012 82);
  --primary: oklch(51% 0.185 27);
  --primary-foreground: oklch(97.4% 0.008 85);
  --ring: oklch(43% 0.190 27);
  --radius: 0px;
}
```