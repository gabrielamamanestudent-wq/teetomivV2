#!/usr/bin/env python3
"""
Night Signal - one Amazon parts list, written everywhere it appears.

Edit parts.json (names, links, pack sizes, prices), then run:
    python update_parts.py
It rewrites the blocks between the "parts:start / parts:end" markers in
README.md, BUILD_GUIDE.md, build-kit.html and slides/build_deck.js.
Rebuild the slides afterwards:  cd slides && node build_deck.js ../Night_Signal_Presentation.pptx
"""
import html
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, "parts.json"), encoding="utf-8"))
PARTS = DATA["parts"]
NOTES = {  # short planner notes
    "unit": lambda p: f"{p['pack']} per pack" if p["pack"] > 1 else "1 per pack",
    "wires": lambda p: "40 M-F + 40 M-M + 40 F-F per kit",
    "laptop": lambda p: "one per laptop, not per wearable",
    "velcro": lambda p: "80 mm per finger cuff · one roll ≈ 100 cuffs",
    "shared": lambda p: "one for the whole project",
}
FIRST_MIN, EXTRA_MIN = 85, 32          # build time: first wearable, each extra one (see BUILD_GUIDE.md)


def buy(p, n, spare=True, chest=False, laptops=1):
    """How many packs of part p to buy for n wearables."""
    k = p["kind"]
    if k == "wires":
        return max(math.ceil(n * (12 if chest else 4) / 40), math.ceil(n * 8 / 40))
    if k == "velcro":
        return math.ceil(n * 80 / 9144)
    if k == "laptop":
        return math.ceil(laptops / 2)
    if k == "shared":
        return 1
    return math.ceil((n + (1 if spare and p.get("spare") else 0)) / p["pack"])


def hm(minutes):
    h, m = divmod(int(round(minutes / 5.0) * 5), 60)
    return f"{h} h {m} min" if h and m else (f"{h} h" if h else f"{m} min")


def money(x):
    return f"${x:,.2f}"


def replace_block(path, tag, lines, js=False):
    full = os.path.join(HERE, path)
    L = open(full, encoding="utf-8").read().split("\n")
    i = next(k for k, l in enumerate(L) if f"{tag}:start" in l)
    j = next(k for k in range(i, len(L)) if f"{tag}:end" in L[k])
    L = L[:i + 1] + lines + L[j:]
    open(full, "w", encoding="utf-8").write("\n".join(L))
    print(f"  {path:28s} {tag}")


def md_link(p):
    return f"[{p['name']}]({p['url']})"


def main():
    checked, how = DATA["checked"], DATA["how_checked"]
    shared = ", ".join(p["short"] for p in PARTS if p["kind"] in ("shared", "laptop", "velcro"))
    note = f"> Checked {checked}: {how} Shared (buy once): {shared}."

    # BUILD_GUIDE.md: full table with prices
    rows = ["| # | Part | Size / spec | Why | Price seen (CA$) |", "|---|---|---|---|---|"]
    rows += [f"| {i} | {md_link(p)} | {p['spec']} | {p['why']} | {money(p['price'])} ({p['price_date']}) |" for i, p in enumerate(PARTS, 1)]
    one = sum(p["price"] * buy(p, 1, spare=False) for p in PARTS)
    replace_block("BUILD_GUIDE.md", "parts", rows + ["", f"**One wearable, everything above: about {money(one)} before tax** (shipping not included).", "", note])

    # BUILD_GUIDE.md: scaling table
    Ns = [1, 3, 5, 10]
    label = {"esp": "ESP32 board", "max": "MAX30102 sensor (+1 spare)", "mpu": "GY-521 (2-pack)", "wire": "ELEGOO wire kit (each wearable uses 4 M-F + 8 F-F)",
             "arm": "Armband pouch", "usb": "3 m data cable (2-pack)", "adp": "USB-C → USB-A adapter (2-pack) · *shared*",
             "vel": "VELCRO roll · *shared* (≈ 100 cuffs per roll)", "ref": "Reference oximeter · *shared*"}
    def unit(p, b):
        if p["kind"] == "wires": return f"{b} kit" + ("s" if b > 1 else "")
        return f"{b} pack" + ("s" if b > 1 else "") if p.get("pack", 1) > 1 or p["kind"] == "laptop" else str(b)
    rows = ["| Buy | " + " | ".join(f"{n} wearable" + ("s" if n > 1 else "") for n in Ns) + " |", "|---" * (len(Ns) + 1) + "|"]
    for p in PARTS:
        rows.append(f"| {label.get(p['id'], p['short'])} | " + " | ".join(unit(p, buy(p, n)) for n in Ns) + " |")
    rows.append("| **Approximate cost, before tax** | " + " | ".join(f"**≈ {money(sum(p['price'] * buy(p, n) for p in PARTS))}**" for n in Ns) + " |")
    rows.append("| **Estimated build time** | " + " | ".join(f"**≈ {hm(FIRST_MIN + EXTRA_MIN * (n - 1))}**" for n in Ns) + " |")
    replace_block("BUILD_GUIDE.md", "scale", rows)

    # README.md: short table
    rows = ["| Part (Amazon.ca) | Size / spec |", "|------|------|"] + [f"| {md_link(p)} | {p['spec']} |" for p in PARTS]
    replace_block("README.md", "parts", rows)

    # build-kit.html: shopping cards
    items = [f'<div class="item"><div class="n">{i}</div><div class="body"><b>{html.escape(p["name"])}</b><span>{html.escape(p["spec"])}'
             f' · ≈ {money(p["price"])}</span><em>{html.escape(p["why"])}</em></div><a class="buy" href="{p["url"]}" target="_blank" rel="noopener">Open on Amazon.ca →</a></div>'
             for i, p in enumerate(PARTS, 1)]
    items.append(f'<p class="faint" style="margin:6px 0 10px;font-size:13px;color:var(--soft)">{html.escape(note[2:])} '
                 f'One wearable: about {money(one)} before tax.</p>')
    replace_block("build-kit.html", "parts", items)

    # build-kit.html: planner data
    flag = {"wires": "wires:true", "velcro": "velcro:true", "laptop": "perLaptop:true", "shared": "shared:true"}
    js = ["  var ITEMS=["]
    for k, p in enumerate(PARTS):
        f = flag[p["kind"]] if p["kind"] in flag else f"pack:{p['pack']}, per:1" + (", spare:true" if p.get("spare") else "")
        js.append(f'    {{id:{json.dumps(p["id"])}, name:{json.dumps(p["short"], ensure_ascii=False)}, url:{json.dumps(p["url"])}, {f}, '
                  f'note:{json.dumps(NOTES[p["kind"]](p), ensure_ascii=False)}, seen:{p["price"]}}}' + ("," if k < len(PARTS) - 1 else ""))
    js.append("  ];")
    js.append(f'  var CHECKED={json.dumps(checked)};')
    replace_block("build-kit.html", "planner-items", js, js=True)

    # slides/build_deck.js: Appendix A table + footnote
    js = ["const parts = ["] + [f"  {json.dumps([p['name'], p['spec'] + ' · ≈ ' + money(p['price']), p['why'], p['url']], ensure_ascii=False)}," for p in PARTS]
    js[-1] = js[-1].rstrip(",") + "];"
    replace_block("slides/build_deck.js", "parts", js, js=True)
    foot = (f"Checked {checked} from Amazon.ca search results; prices change, check at checkout. One wearable ≈ {money(one)} before tax. "
            "Shared items are bought once. Only the MAX30102 needs soldering (4 pins).")
    replace_block("slides/build_deck.js", "parts-note",
                  [f'T(s, {json.dumps(foot, ensure_ascii=False)}, {{ x: 0.75, y: 6.62, w: 11.8, h: 0.45, fontSize: 10.5, color: C.GRAY }});'], js=True)
    print(f"one wearable ≈ {money(one)}; " + "; ".join(f"{n} ≈ {money(sum(p['price'] * buy(p, n) for p in PARTS))}" for n in Ns))


if __name__ == "__main__":
    main()
