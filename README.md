# ZCode 开源事件分析

> 一份 10 页的单文件 HTML 调查报告：从「静默上传代码仓库」被曝光，到仓库上线，只用了 2–3 天。

浏览器直接打开 `index.html` 即放映——无需构建、无需联网、无外部依赖。

## 特性

- **单文件自包含**：CSS、JavaScript、字体全部内嵌，双击即可放映，拷进 U 盘也能用
- **中文字体内嵌**：思源宋体 / 思源黑体按实际用字子集化（641 字 → 450 KB），任何设备字形一致，不碰系统字体
- **零 AI 味视觉**：纸感浅色 + 衬线大标题 + 单一信号红；无渐变、无玻璃拟态、无 emoji 图标、无发光
- **双模响应式**：桌面按 16:9 舞台自动缩放；手机与竖屏自动切为文档式滚动，字号不缩水
- **可访问**：键盘全操作、可见焦点环、`prefers-reduced-motion`、非活动页 `inert`
- **可打印**：`@media print` 一页一张，可直接导出 PDF

## 快速开始

```bash
git clone https://github.com/199084/zcode-ppt.git
cd zcode-ppt

open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### 操作

| 操作 | 键位与手势 |
|---|---|
| 下一页 | `→` `↓` `空格` `PageDown` `Enter`，或点击屏幕右侧 |
| 上一页 | `←` `↑` `PageUp`，或点击屏幕左侧 |
| 首页 / 末页 | `Home` / `End` |
| 跳页 | 数字键 `1`–`9`、`0`，或点击左侧页码轨道 |
| 移动端 | 上下滚动阅读，顶部显示页码与进度 |

## 目录结构

```
.
├── index.html          # 成品：单文件幻灯片（发布用）
├── DESIGN.md           # 设计系统：配色、字体、版式与结构规则
├── tokens.css          # 设计 token 的可移植版本
├── src/deck.src.html   # 源文件（含字体占位符）
└── build/
    ├── build.py        # 字体子集化 + 内嵌，产出 index.html
    └── verify.mjs      # 静态与渲染自检
```

## 重新构建

改了文案后**必须重跑构建**，否则新增的字会落到系统回退字体上：

```bash
python3 build/build.py     # 重新子集化并生成 index.html
node build/verify.mjs      # 可选：跑一遍自检
```

构建脚本只向 Google Fonts 请求**用到的字**，结果缓存在 `build/.cache/`，重跑不再联网。

## 设计

完整设计系统见 [DESIGN.md](DESIGN.md)。一句话概括：借 Wired 的严格编辑式版式（油墨黑白、直角零圆角、细线分隔）与暖纸色底，以思源宋体承载展示字，用**单一信号红**承担全部强调。

## 已知问题

- **窄屏文档模式需要横向滚动**：在 ≤ 约 500px 的宽度下，版面会按内容自然宽度（约 670px）排布。原因是 Chromium 在极窄宽度下会陷入布局死循环——把舞台强行压到视口宽度会让渲染进程直接卡死，因此当前保留自然宽度并允许横向滚动，保证内容可达。欢迎有 Blink 布局经验的同学来修。

## 数据来源

Hacker News · Reuters · DevOps.com · Business Insider · [zai-org/ZCode](https://github.com/zai-org/ZCode) README

## 许可

[MITNC-1.0](LICENSE)\n\nMITNC-1.0 是自定义的 source-available 许可，不属于 OSI 认可的开源许可证；它仅授权本仓库权利人有权许可的内容，第三方及上游材料仍适用其各自条款。