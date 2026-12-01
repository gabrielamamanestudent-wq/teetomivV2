# Night Signal 🌙

A low-cost wearable (MAX30102 fingertip sensor + ESP32) that records blood
oxygen (SpO₂) and heart rate once per second and streams it over **Bluetooth**.

**Revised research question (scope agreed with Ms. Ireland on Oct 9; revised proposal to be sent for her review):** how closely do
the wearable's SpO₂ and heart-rate readings agree with a Health Canada-authorized
fingertip pulse oximeter, and can software reliably flag **oxygen desaturation
events** (≥ 3 points below a moving baseline for ≥ 10 s)?

> ⚠️ **This project does not detect, confirm or diagnose sleep apnea.** Oxygen and
> heart rate alone cannot tell an apnea from other causes of an oxygen dip, and
> not every apnea causes a large dip. The software reports **desaturation events per
> hour of valid recording**, which is *not* an apnea–hypopnea index (AHI).
> Educational prototype only, not a medical device.

> 📊 **Status:** no real data has been collected yet. Every chart and number in the
> app and slides so far comes from **simulated demonstration data** (`demo_*.csv`).
> See `REVIEW_AND_STATUS.md` for what is done, what is planned and what is pending.

---

## What's in here

```
night-signal/
├── Night_Signal_Presentation.pptx   # final deck (school format, 8:40 spoken + appendix; Inter font, imports cleanly into Google Slides)
├── Night_Signal_Cue_Cards.docx      # one cue card per slide + Q&A cards + full practice script (uploads to Google Docs)
├── REVIEW_AND_STATUS.md (+ .pdf)    # scientific review for Ms. Ireland: claims corrected, planned vs done, open items
├── Night_Signal_Ethics.docx (+ .pdf) # ethics package (revised scope, DRAFT): protocol, risk assessment, consent, data sheets
├── Night_Signal_Proposal_ORIGINAL_superseded.docx  # original Sep 25 proposal, kept as a record only (superseded)
├── parts.json + update_parts.py     # THE Amazon parts list: edit parts.json, run update_parts.py, every list updates
├── forms/                           # REVISED proposal form (filled PDF + Word), Technoscience copy-and-paste answers, and their builders
├── BUILD_GUIDE.md                   # no-solder assembly, Bluetooth pairing, troubleshooting
├── firmware/
│   └── night_signal_esp32.ino        # v3.2: sensors + self-test + finger, 1 reading/s, UNIT_NUMBER for extra units
├── analysis/
│   ├── protocol.py        # the device's line format (shared by every script)
│   ├── check_device.py    # ✅ run before every recording: proves the device works
│   ├── record.py          # logs a night from the device (USB or Bluetooth)
│   ├── analyze.py         # signal quality + desaturation events per valid hour, the night chart
│   ├── validate.py        # #1 accuracy vs a reference oximeter (Bland–Altman)
│   ├── signals.py         # exploratory: estimated breathing rate + approximate HRV
│   ├── position.py        # exploratory: desaturation events per valid hour by position
│   ├── train_model.py     # exploratory: machine learning vs the rule-based desaturation flagger
│   ├── heart.py           # exploratory: fast / slow / unsteady heart-rate stretches (no arrhythmia detection)
│   ├── asthma.py          # exploratory: estimated breathing rate + movement jolts (cannot detect asthma)
│   ├── simulate.py        # DEMONSTRATION data generator (writes demo_*.csv; --profile desat | heart | asthma)
│   └── fake_device.py     # fake wearable on a virtual serial port (Mac/Linux)
├── app/
│   ├── index.html         # the companion app (built — open with start_app.py)
│   ├── start_app.py       # serves the app at http://localhost:8000 (needed for Live mode)
│   ├── build_app.py       # rebuilds index.html from your recorded nights
│   ├── app_template.html  # the app's design + code
│   ├── 3d.html            # the interactive 3D model (exploded view, real sizes)
│   ├── screenshots/       # pictures used in the app's Progress gallery
│   └── photos/            # put prototype-1.jpg, prototype-2.jpg … here
└── slides/
    ├── build_deck.js      # rebuilds the presentation from slides/assets/
    ├── speaker_script.md  # timed script for the 7–10 minute talk
    ├── build_cue_cards.js # builds Night_Signal_Cue_Cards.docx from cue_cards.json (written by build_deck.js)
    ├── GOOGLE_UPLOAD_PROMPTS.md # how to put the deck in Google Slides and the cue cards in Google Docs
    └── assets/            # charts, 3D renders, app screenshots, QR codes
```

---

## Public links (QR codes)

The slides' QR codes open these pages in Safari or any phone browser, with no login:

- App: https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/app/
- 3D model (click **Present full screen**): https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/app/3d.html
- Buy, build, connect: https://gabrielamamanestudent-wq.github.io/teetomivV2/science-fair/night-signal/build-kit.html

They are served by **GitHub Pages**, which must be switched on once: repository **Settings → Pages →
Deploy from a branch → `claude/science-fair-medical-project-7k0wk4`, folder `/ (root)` → Save**.
Regenerate the QR images with `python slides/make_qr.py`.

---

## Try everything right now (no hardware)

```bash
cd analysis
pip install -r requirements.txt
python simulate.py --hours 7 --events 22 --out demo_night.csv     # simulated night (+ reference + labels)
python simulate.py --hours 7 --events 6 --profile heart  --out demo_heart_night.csv
python simulate.py --hours 7 --events 6 --profile asthma --out demo_asthma_night.csv

python analyze.py demo_night.csv                       # main: desaturation events per valid hour
python validate.py demo_night.csv demo_night_reference.csv   # main: agreement with the reference
python position.py demo_night.csv                      # exploratory
python signals.py demo_night.csv                       # exploratory
python train_model.py demo_night.csv demo_night_labels.csv   # exploratory
python heart.py demo_heart_night.csv                   # exploratory
python asthma.py demo_asthma_night.csv                 # exploratory
```

Files named `demo_*` are labelled **DEMONSTRATION DATA (simulated)** in every report
and chart. Accuracy numbers from demo files only show that the code runs: the simulated
"reference" is made from the same invented data, so it says nothing about the real device.

Test the device pipeline with the fake wearable (Mac/Linux):

```bash
python fake_device.py            # prints a port such as /dev/pts/3
python check_device.py --port /dev/pts/3 --seconds 10
python fake_device.py --broken-mpu   # check_device should now say NOT READY
```

---

## The real device

**Step-by-step assembly (no soldering except 4 pins) and Bluetooth pairing: see [`BUILD_GUIDE.md`](BUILD_GUIDE.md).**

### Parts (exact sizes) — the no-solder kit

<!-- parts:start (generated by update_parts.py from parts.json) -->
| Part (Amazon.ca) | Size / spec |
|------|------|
| [AITRIP ESP32 ESP-WROOM-32 board, USB-C, CP2102, 30-pin (1 pc)](https://www.amazon.ca/AITRIP-ESP-WROOM-32-Development-Microcontroller-Compatible/dp/B0DF2YJSHN) | ≈ 52 × 28 mm · header pins pre-soldered (check photos) |
| [HiLetgo MAX30102 breakout (model 3-01-1506, 1 pc)](https://www.amazon.ca/HiLetgo-MAX30102-Breakout-Oximetry-Solution/dp/B07QC67KMQ) | 14 × 14 mm · header pins loose: solder 4 |
| [SHILLEHTEK MPU-6050 GY-521, pre-soldered (2-pack)](https://www.amazon.ca/Pre-Soldered-Accelerometer-Raspberry-Compatible-Arduino/dp/B0BMY15TC4) | ≈ 21 × 16 mm · 3–5 V · I²C |
| [ELEGOO 120 Dupont wires (EL-CP-004): 40 M-F, 40 M-M, 40 F-F](https://www.amazon.ca/Elegoo-120pcs-Multicolored-Breadboard-arduino/dp/B01EV70C78) | 20 cm each |
| [GUZACK running armband with zipper pouch, size M (phones up to 6.9″)](https://www.amazon.ca/Running-Zipper-Black-Up-6-9/dp/B09ST4HGYS) | pouch holds a 6.9″ phone, far bigger than the 52 × 28 mm board |
| [Anker USB-A to USB-C cable, 10 ft (3 m), 2-pack, 480 Mbps data](https://www.amazon.ca/Anker-2-Pack-Premium-Samsung-Galaxy/dp/B0CLXZ5XK4) | 3 m · charging + data (480 Mbps), so it also uploads the code |
| [Anker USB-C to USB 3.0 female adapter (2-pack)](https://www.amazon.ca/Adapter-Anker-High-Speed-Transfer-Notebook/dp/B08HZ6PS61) | USB-C plug → USB-A socket |
| [VELCRO Brand Wide Straps VEL-30768-AMS, black](https://www.amazon.ca/VELCRO-Brand-VEL-30768-AMS-Self-Gripping-Organization/dp/B09QH2NVM1) | 1 in (25 mm) × 30 ft · self-gripping · cut ≈ 80 mm |
| [Elite Medica Premium Fingertip Pulse Oximeter EM-PO2 (black)](https://www.amazon.ca/Elite-Medica-Fingertip-Saturation-Batteries/dp/B0DSGP91PB) | listed as Health Canada authorized · 70–100% · 2 AAA included · licence no. not shown: check the box |
<!-- parts:end -->

You probably already have a USB phone charger (the wall plug) and black electrical tape.
Everything plugs together with jumper wires. Only the MAX30102's 4 header pins need
soldering, which takes about 5 minutes for a teacher or anyone with a soldering iron.

### Wiring (each sensor gets its own pins — nothing is shared or spliced)

| Sensor pin | ESP32 pin | Notes |
|------|------------|-------|
| MAX30102 VIN / GND | 3V3 / GND | right-hand side of the board |
| MAX30102 SDA / SCL | GPIO 21 / GPIO 22 | I²C bus 0 |
| GY-521 VCC / GND | VIN / GND | left-hand side; 5 V from USB, the GY-521 has its own 3.3 V regulator |
| GY-521 SDA / SCL | GPIO 33 / GPIO 32 | I²C bus 1 (100 kHz, fine on a long chest wire) |

### Power
Bluetooth draws roughly 100 mA, so a small 500 mAh battery would last only about
**4–5 hours**. Prototype v1 therefore runs from a USB phone charger through a 3 m cable,
which lasts all night. The 3D model shows the planned v2: a sealed case with its own battery.

### Every session

1. Flash `firmware/night_signal_esp32.ino` (see `BUILD_GUIDE.md`, Phase A).
2. Pair **NightSignal** over Bluetooth (or use the USB cable). On a Mac the port is `/dev/cu.NightSignal`; on Windows a COM port such as `COM5`.
3. `python check_device.py --port COM5` → must say **READY**.
4. Only after approval and consent: `python record.py --port COM5` all night, Ctrl+C in the morning (Mac: `caffeinate -i python3 record.py --port /dev/cu.NightSignal`).
5. Run the analysis scripts, then rebuild the app and slides with your real data:

```bash
cd app
python build_app.py --night ../analysis/night.csv --reference ../analysis/night_reference.csv \
  --labels ../analysis/night_labels.csv --heart ../analysis/heart_night.csv \
  --asthma ../analysis/asthma_night.csv --images screenshots
python start_app.py          # Chrome/Edge: Live tab connects to the device
```

### Putting real results into the slides (one command)

For each 30-minute accuracy session you have two files: the wearable's recording
(from `record.py`) and the reference readings you wrote down every 2 minutes,
typed into a CSV with the columns `timestamp,ref_spo2,ref_hr`. Then:

```bash
cd analysis
python update_results.py --session session1.csv session1_reference.csv \
                         --session session2.csv session2_reference.csv \
                         --night night1.csv            # --night only if overnight recordings were approved
```

It combines every session, redraws the two result charts, writes `slides/results.json`,
and rebuilds the slides and cue cards. "What I'll measure" becomes **What I measured**,
"How I'll know if I'm right" becomes **Was I right?**, and the conclusion slide shows the
result and whether the hypothesis held. Read the new slides with Ms. Ireland before presenting.
(`python update_results.py --demo` puts the practice data back.)

---

## Safety & testing

- **No testing on anyone, including myself, until** Ms. Ireland accepts the revised
  proposal, the Technoscience ethics committee issues its approval, and consent is signed.
- The optional breath-hold test (only if approved) uses short, voluntary breath-holds
  **while awake, seated and supervised**. It checks whether induced oxygen dips are
  flagged at the logged times; it does **not** validate detecting sleep apnea during sleep.
- Never hold your breath while asleep.
