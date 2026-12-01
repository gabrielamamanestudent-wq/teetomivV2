#!/usr/bin/env python3
"""
Night Signal - put REAL results into the slides in one step
===========================================================

After your accuracy sessions (and, if approved, overnight recordings), run:

    python update_results.py --session session1.csv session1_reference.csv \\
                             --session session2.csv session2_reference.csv \\
                             [--night night1.csv --night night2.csv]

It
  1. pools every accuracy session into one agreement result (bias and 95%
     limits of agreement, in percentage points) and draws one chart,
  2. analyses each overnight file (valid signal, flagged dips per valid hour),
  3. writes ../slides/results.json and the charts in ../slides/assets/,
  4. rebuilds the slides and the cue cards (if Node.js is installed),
so the "pending" results become your real numbers.

Files whose names start with demo_ are treated as DEMONSTRATION data, and the
slides keep saying so. Check the new slides with your teacher before presenting:
the numbers are calculated for you, but the conclusion is yours to explain.

    python update_results.py --demo     # rebuild from the built-in demonstration data
"""
import argparse
import datetime as dt
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

import analyze
import validate
import chart_style as cs
cs.apply()

HERE = os.path.dirname(os.path.abspath(__file__))
SLIDES = os.path.join(HERE, "..", "slides")
ASSETS = os.path.join(SLIDES, "assets")


def pooled_agreement(sessions):
    dev, ref, hr_d, n_hr, used = [], [], [], 0, 0
    for d, r in sessions:
        a = validate.agreement(d, r)
        if a is None:
            print(f"  ! {os.path.basename(d)}: fewer than 5 readings could be paired, skipped")
            continue
        used += 1
        dev.extend(a["device"]); ref.extend(a["ref"])
        if a["hr"]:
            hr_d.append(a["hr"]); n_hr += a["hr"]["n"]
    if not dev:
        sys.exit("No accuracy session could be analysed. Check the file pairs.")
    dev, ref = np.array(dev, float), np.array(ref, float)
    diff = dev - ref
    bias, sd = float(diff.mean()), float(diff.std(ddof=1))
    out = {"sessions": used, "pairs": int(len(diff)), "bias": bias, "loa_low": bias - 1.96 * sd, "loa_high": bias + 1.96 * sd,
           "mae": float(np.abs(diff).mean()), "dev": dev, "ref": ref, "diff": diff}
    out["within3"] = bool(out["loa_low"] >= -3 and out["loa_high"] <= 3)
    if hr_d:   # combine sessions' heart-rate results, weighted by number of pairs
        w = np.array([h["n"] for h in hr_d], float)
        out["hr"] = {"pairs": n_hr, **{k: float(np.average([h[k] for h in hr_d], weights=w)) for k in ("bias", "loa_low", "loa_high", "mae")}}
    else:
        out["hr"] = None
    return out


def agreement_chart(a, demo, out_png):
    avg = (a["dev"] + a["ref"]) / 2
    fig, ax = plt.subplots(figsize=(5.8, 4.2))
    ax.scatter(avg, a["diff"], color=cs.BLUE, alpha=0.55, s=40, lw=0, zorder=3)
    ax.axhspan(-3, 3, color=cs.GREEN, alpha=0.08, lw=0, zorder=0)            # the hypothesis band
    ax.axhline(a["bias"], color=cs.INK, lw=1.6)
    for y in (a["loa_low"], a["loa_high"]):
        ax.axhline(y, color=cs.PINK, ls=(0, (4, 4)), lw=1.4)
    cs.end_label(ax, a["bias"], f"average gap {a['bias']:+.1f}", cs.INK)
    cs.end_label(ax, a["loa_high"], f"{a['loa_high']:+.1f}", cs.PINK)
    cs.end_label(ax, a["loa_low"], f"{a['loa_low']:+.1f}", cs.PINK)
    cs.title(ax, "Wearable vs reference oximeter",
             f"{a['pairs']} paired readings · {a['sessions']} session" + ("s" if a["sessions"] != 1 else ""), demo=demo)
    ax.set_xlabel("Average of the two readings (SpO₂ %)")
    ax.set_ylabel("Wearable − reference (points)")
    ax.set_ylim(min(-4.5, a["diff"].min() - 0.5), max(4.5, a["diff"].max() + 0.5))
    fig.tight_layout(); fig.savefig(out_png, dpi=180); plt.close(fig)


def nights_summary(paths):
    if not paths:
        return None, None
    tot = {"nights": 0, "events": 0, "valid_hours": 0.0, "total_hours": 0.0}
    first = None
    for p in paths:
        df = analyze.load(p)
        ev = analyze.find_events(df, 3.0, 10.0, 120.0)
        r = analyze.event_rate(df, ev)
        tot["nights"] += 1; tot["events"] += r["events"]
        tot["valid_hours"] += r["valid_hours"]; tot["total_hours"] += r["total_hours"]
        if first is None:
            first = (df, ev, p)
    tot["valid_pct"] = 100 * tot["valid_hours"] / tot["total_hours"] if tot["total_hours"] else float("nan")
    tot["rate"] = tot["events"] / tot["valid_hours"] if tot["valid_hours"] else float("nan")
    return tot, first


def rebuild():
    node = shutil.which("node")
    if not node:
        print("\nNode.js not found: run these to rebuild the slides and cue cards:\n"
              "  cd slides && node build_deck.js ../Night_Signal_Presentation.pptx && node build_cue_cards.js ../Night_Signal_Cue_Cards.docx")
        return
    for script, out in (("build_deck.js", "../Night_Signal_Presentation.pptx"), ("build_cue_cards.js", "../Night_Signal_Cue_Cards.docx")):
        r = subprocess.run([node, script, out], cwd=SLIDES, capture_output=True, text=True)
        print("  " + (r.stdout.strip() or r.stderr.strip()[-300:]))


def demo_inputs(tmp):
    """Make the built-in demonstration files (simulated) in a temporary folder."""
    sim = os.path.join(HERE, "simulate.py")
    out = os.path.join(tmp, "demo_night.csv")
    subprocess.run([sys.executable, sim, "--hours", "7", "--events", "22", "--out", out], check=True, capture_output=True)
    return [(out, out.replace(".csv", "_reference.csv"))], [out]


def main():
    ap = argparse.ArgumentParser(description="Put Night Signal results into the slides.")
    ap.add_argument("--session", nargs=2, action="append", metavar=("DEVICE_CSV", "REFERENCE_CSV"), default=[],
                    help="one seated accuracy session: the wearable's CSV and the reference readings CSV")
    ap.add_argument("--night", action="append", default=[], help="an overnight recording (optional, only if approved)")
    ap.add_argument("--demo", action="store_true", help="use the built-in demonstration (simulated) data")
    ap.add_argument("--no-rebuild", action="store_true", help="only write results.json and the charts")
    args = ap.parse_args()

    tmp = None
    if args.demo:
        tmp = tempfile.mkdtemp(prefix="ns_demo_")
        args.session, args.night = demo_inputs(tmp)
    if not args.session:
        ap.error("give at least one --session DEVICE_CSV REFERENCE_CSV (or --demo)")

    files = [d for d, _ in args.session] + args.night
    demo = any(analyze.is_demo(f) for f in files)
    if demo and not all(analyze.is_demo(f) for f in files):
        sys.exit("Do not mix demo_ files with real recordings.")

    a = pooled_agreement(args.session)
    agreement_chart(a, demo, os.path.join(ASSETS, "validation.png"))
    nights, first = nights_summary(args.night)
    if first:
        df, ev, p = first
        d0 = df["timestamp"].iloc[0]
        analyze.make_plot(df, ev, os.path.join(ASSETS, "oxygen.png"),
                          f"{d0:%b} {d0.day}, {d0.year} · {len(ev)} flagged dips / {df.attrs['valid_s'] / 3600:.1f} valid h")

    res = {"mode": "demo" if demo else "real", "updated": dt.date.today().isoformat(),
           "spo2": {k: round(a[k], 2) for k in ("bias", "loa_low", "loa_high", "mae")} | {"pairs": a["pairs"], "sessions": a["sessions"], "within3": a["within3"]},
           "hr": {k: round(v, 2) if isinstance(v, float) else v for k, v in a["hr"].items()} if a["hr"] else None,
           "nights": {k: round(v, 2) if isinstance(v, float) else v for k, v in nights.items()} if nights else None}
    json.dump(res, open(os.path.join(SLIDES, "results.json"), "w"), indent=1)

    s = res["spo2"]
    print("\n" + "=" * 60)
    print("  RESULTS FOR THE SLIDES (" + ("DEMONSTRATION data" if demo else "REAL recordings") + ")")
    print("=" * 60)
    print(f"  Accuracy: {s['pairs']} pairs from {s['sessions']} session(s)")
    print(f"    average gap {s['bias']:+.2f} points; 95% of gaps between {s['loa_low']:+.2f} and {s['loa_high']:+.2f}")
    print(f"    hypothesis (95% within ±3 points): {'SUPPORTED' if s['within3'] else 'NOT supported'} for seated rest")
    if res["hr"]:
        h = res["hr"]; print(f"  Heart rate: average gap {h['bias']:+.1f} bpm; 95% between {h['loa_low']:+.1f} and {h['loa_high']:+.1f} bpm")
    if nights:
        n = res["nights"]
        print(f"  Nights: {n['nights']} · valid signal {n['valid_pct']:.0f}% ({n['valid_hours']:.1f} of {n['total_hours']:.1f} h) · "
              f"{n['events']} flagged dips = {n['rate']:.1f} per valid hour (not an AHI)")
    print("=" * 60)
    print("  Wrote slides/results.json and the charts in slides/assets/.")
    if not args.no_rebuild:
        rebuild()
    if tmp:
        shutil.rmtree(tmp, ignore_errors=True)
    print("  Check the new slides with your teacher before presenting.\n")


if __name__ == "__main__":
    main()
