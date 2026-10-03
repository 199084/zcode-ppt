#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ZCode 开源事件分析 · 单文件构建脚本

把 deck 里出现的每一个字（汉字、拉丁、数字、标点）按需子集化，再 base64 内嵌进
HTML，产出**零依赖、离线可用、跨设备字形一致**的 index.html。

用法：
    python3 build/build.py

输入：src/deck.src.html        含 /*__FONTS__*/ 占位符
输出：index.html               自包含单文件
     build/fonts.lock.json     本次子集元数据（便于复现与体积审计）
     build/.cache/*.woff2      下载缓存，重跑不再联网

改完文案后重跑本脚本即可，否则新增的字会落到系统回退字体上。
"""

import base64
import hashlib
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "deck.src.html")
OUT = os.path.join(ROOT, "index.html")
CACHE = os.path.join(ROOT, "build", ".cache")
LOCK = os.path.join(ROOT, "build", "fonts.lock.json")
PLACEHOLDER = "/*__FONTS__*/"

UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36")
CHUNK_SIZE = 180
FAMILIES = [
    ("Noto Serif SC", (700, 900)),
    ("Noto Sans SC", (400, 700)),
    ("JetBrains Mono", (400, 700)),
]
# 拉丁等宽字体不含汉字：这类字体只取拉丁 + 常用符号子集，汉字由中文字体渲染。
LATIN_ONLY = {"JetBrains Mono"}
LATIN_EXTRA = "·–—…×°←→≠‹›‘’“”"


def fetch(url, tries=6):
    """带指数退避的下载；Google Fonts 偶发限流会返回 400，重试可恢复。"""
    last = None
    delays = [1, 2, 4, 8, 16, 20]
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            last = e
            if i < tries - 1:
                time.sleep(delays[min(i, len(delays) - 1)])
    raise RuntimeError("下载失败：%s（%s）" % (url[:90], last))


def collect_charset(html):
    """deck 里真正会被渲染的字符：可打印 ASCII + 全部非 ASCII。"""
    chars = set(chr(c) for c in range(0x20, 0x7F))
    for ch in html:
        if ord(ch) > 0x7E and not ch.isspace():
            chars.add(ch)
    chars.discard("\u00a0")
    return sorted(chars)


def chunked(seq, size):
    for i in range(0, len(seq), size):
        yield seq[i:i + size]


def subset_pieces(family, weight, text, stats):
    """取 (family, weight) 下只含 text 的 woff2；失败时对半拆分重试，返回 [(chars, woff2), ...]。"""
    key = hashlib.sha1(("%s|%s|%s" % (family, weight, text)).encode("utf-8")).hexdigest()[:20]
    os.makedirs(CACHE, exist_ok=True)
    cached = os.path.join(CACHE, key + ".woff2")
    if os.path.exists(cached):
        with open(cached, "rb") as f:
            stats["cache_hits"] += 1
            return [(text, f.read())]

    fam = family.replace(" ", "+")
    q = urllib.parse.quote(text, safe="")
    css_url = "https://fonts.googleapis.com/css2?family=%s:wght@%d&text=%s" % (fam, weight, q)
    try:
        time.sleep(0.4)  # 主动限速，避免触发 Google 侧限流
        css = fetch(css_url).decode("utf-8", "replace")
        urls = re.findall(r"url\((https://[^)]+)\)", css)
        if not urls:
            raise RuntimeError("Google Fonts 未返回字体地址")
        data = fetch(urls[0])
        stats["requests"] += 2
    except Exception:  # noqa: BLE001
        # 拉丁字体遇到不支持的字符会 400：先剔除，再退回对半拆分。
        ascii_only = "".join(c for c in text if ord(c) < 0x7F)
        if ascii_only and len(ascii_only) < len(text):
            stats["dropped"] += len(text) - len(ascii_only)
            return subset_pieces(family, weight, ascii_only, stats)
        if len(text) <= 24:
            raise
        mid = len(text) // 2
        head = subset_pieces(family, weight, text[:mid], stats)
        tail = subset_pieces(family, weight, text[mid:], stats)
        return head + tail

    with open(cached, "wb") as f:
        f.write(data)
    stats["downloads"] += 1
    return [(text, data)]


def build_font_faces(charset):
    stats = {"downloads": 0, "cache_hits": 0, "requests": 0, "dropped": 0}
    blocks = []
    per_family = {}
    for family, weights in FAMILIES:
        fam_charset = charset
        if family in LATIN_ONLY:
            keep = set(chr(c) for c in range(0x20, 0x7F)) | set(LATIN_EXTRA)
            fam_charset = [c for c in charset if c in keep]
        for weight in weights:
            raw = 0
            for chunk in chunked(fam_charset, CHUNK_SIZE):
                for text, woff2 in subset_pieces(family, weight, "".join(chunk), stats):
                    raw += len(woff2)
                    b64 = base64.b64encode(woff2).decode("ascii")
                    ur = ", ".join("U+%X" % ord(c) for c in text)
                    blocks.append(
                        "@font-face{font-family:'%s';font-style:normal;font-weight:%d;"
                        "font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');"
                        "unicode-range:%s;}" % (family, weight, b64, ur)
                    )
            per_family["%s %d" % (family, weight)] = raw
    stats["raw_bytes"] = sum(per_family.values())
    stats["families"] = per_family
    return "\n".join(blocks), stats


def main():
    if not os.path.exists(SRC):
        sys.exit("找不到源文件：%s" % SRC)
    with open(SRC, encoding="utf-8") as f:
        html = f.read()
    if PLACEHOLDER not in html:
        sys.exit("源文件缺少占位符 %s" % PLACEHOLDER)

    charset = collect_charset(html)
    print("字符集：%d 个（含拉丁/数字/标点）" % len(charset))

    faces, stats = build_font_faces(charset)
    out = html.replace(PLACEHOLDER, faces)

    with open(OUT, "w", encoding="utf-8") as f:
        f.write(out)

    lock = {
        "charset_size": len(charset),
        "chunk_size": CHUNK_SIZE,
        "raw_font_bytes": stats["raw_bytes"],
        "per_family_bytes": stats["families"],
        "downloads": stats["downloads"],
        "cache_hits": stats["cache_hits"],
        "output_bytes": os.path.getsize(OUT),
    }
    with open(LOCK, "w", encoding="utf-8") as f:
        json.dump(lock, f, ensure_ascii=False, indent=2)

    print("内嵌字体：%.1f KB（原始）" % (stats["raw_bytes"] / 1024))
    for k, v in sorted(stats["families"].items()):
        print("   %-22s %6.1f KB" % (k, v / 1024))
    print("输出：%s（%.1f KB）" % (OUT, lock["output_bytes"] / 1024))


if __name__ == "__main__":
    main()