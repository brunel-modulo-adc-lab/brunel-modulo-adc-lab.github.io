"""Build the downloadable files of the Data page from the oscilloscope records.

Run from the repository root:

    python _release/build.py

Reads  _data/signals.yaml
       _release/raw/<id>/<raw>CH1.CSV, <raw>CH2.CSV, <raw>TEK.SET, <raw>TEK.png
Writes data/files/<id>.csv, <id>.mat, <id>.npz, <id>.zip
       data/files/brunel-modulo-adc-single-channel.zip

Requires numpy, scipy and PyYAML. Time stamps inside the archives are fixed,
so rebuilding without changes reproduces the same files.
"""

import csv
import io
import json
import os
import zipfile

import numpy as np
import yaml
from scipy.io import savemat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "_release", "raw")
OUT = os.path.join(ROOT, "data", "files")

URL = "https://brunel-modulo-adc-lab.github.io/data/"
ARCHIVE = "brunel-modulo-adc-single-channel"
STAMP = (2026, 12, 1, 0, 0, 0)
LICENSE = (
    "Creative Commons Attribution 4.0 International (CC BY 4.0), "
    "https://creativecommons.org/licenses/by/4.0/"
)
CITATION = (
    'Z. Li, W. Yan, L. Gan, G. Li, and H. Liu, "An FPGA-Calibrated Modulo ADC '
    'for High-Dynamic-Range Signal Acquisition," IEEE Open Journal of Circuits '
    "and Systems, 2026, doi:10.1109/OJCAS.2026.3694303."
)


def read_tek_csv(path):
    """Waveform of a Tektronix TDS/TBS CSV file: time in column 4, volts in column 5."""
    t, v = [], []
    with open(path, newline="") as f:
        for row in csv.reader(f):
            t.append(float(row[3]))
            v.append(float(row[4]))
    return np.array(t), np.array(v)


def zip_entry(zf, name, data):
    info = zipfile.ZipInfo(name, date_time=STAMP)
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    zf.writestr(info, data)


def npz_bytes(arrays):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        for key, value in arrays.items():
            arr = io.BytesIO()
            np.lib.format.write_array(arr, np.asarray(value), allow_pickle=False)
            zip_entry(zf, key + ".npy", arr.getvalue())
    return buf.getvalue()


def mat_bytes(variables):
    buf = io.BytesIO()
    savemat(buf, variables, oned_as="column", do_compression=True)
    data = bytearray(buf.getvalue())
    # the 116-byte MAT header carries the creation time, replace it by a fixed text
    header = b"MATLAB 5.0 MAT-file, Modulo ADC Research, Brunel University of London"
    data[:116] = header.ljust(116, b" ")
    return bytes(data)


def describe(rec):
    """Text lines describing one record, shared by the README files."""
    signal = rec["signal"]
    if rec.get("bandwidth"):
        signal += f", bandwidth {rec['bandwidth']}"
    signal += f", repeated at {rec['repetition']}"
    sampling = f"{rec['rate']}, {rec['samples']} samples ({rec['duration']})"
    if rec.get("of"):
        sampling += f", oversampling factor {rec['of']}"
    return [
        f"Signal                {signal}",
        f"Folding threshold     λ = {rec['lambda']} V",
        f"Folding-depth ratio   ρ = {rec['rho']}",
        f"Sampling              {sampling}",
        f"Oscilloscope          {rec['scope']}, captured {rec['captured']}",
        f"Channels              input on {rec['input']}, folded output on {rec['output']}",
    ]


def readme(rec, raw_files):
    rid = rec["id"]
    lines = [
        f"Measured modulo ADC signal, record {rid}",
        "Modulo ADC Research, Brunel University of London",
        URL,
        "",
        *describe(rec),
        "",
        "Files",
        f"  {rid}.csv   columns time_s, input_V, output_V",
        f"  {rid}.mat   t (s), x (input, V), y (folded output, V), lambda (V), info",
        f"  {rid}.npz   the same arrays and values, info as a JSON string",
        "  raw/      oscilloscope files: " + ", ".join(raw_files),
        "            (CH1/CH2 waveforms, TEK.SET settings, TEK.png screen capture)",
        "",
        "Time is measured from the oscilloscope trigger.",
        "Both channels are quantized by the 8-bit oscilloscope.",
    ]
    offset = rec["input_offset"]
    if offset:
        lines.append(
            f"x is the recorded input {'plus' if offset > 0 else 'minus'} {abs(offset):.2f} V, "
            "which matches its DC level to that of the folding circuit."
        )
    lines += ["", f"License   {LICENSE}", f"Citation  {CITATION}", ""]
    return "\n".join(lines)


def build_record(rec):
    rid, prefix = rec["id"], rec["raw"]
    src = os.path.join(RAW, rid)
    t, ch = None, {}
    for name in ("CH1", "CH2"):
        t_ch, ch[name] = read_tek_csv(os.path.join(src, f"{prefix}{name}.CSV"))
        if t is None:
            t = t_ch
        elif not np.allclose(t, t_ch):
            raise ValueError(f"{rid}: CH1 and CH2 have different time axes")
    x = np.round(ch[rec["input"]] + rec["input_offset"], 6)
    y = np.round(ch[rec["output"]], 6)
    lam = float(rec["lambda"])

    info = {
        "id": rid,
        "signal": rec["signal"],
        "bandwidth": rec.get("bandwidth", ""),
        "repetition": rec["repetition"],
        "lambda_V": lam,
        "rho": float(rec["rho"]),
        "sample_rate": rec["rate"],
        "oscilloscope": rec["scope"],
        "captured": rec["captured"],
        "input_channel": rec["input"],
        "output_channel": rec["output"],
        "input_offset_V": float(rec["input_offset"]),
        "url": URL,
        "license": LICENSE,
        "citation": CITATION,
    }

    csv_text = "time_s,input_V,output_V\n" + "".join(
        f"{a:.9g},{b:.6g},{c:.6g}\n" for a, b, c in zip(t, x, y)
    )
    files = {
        f"{rid}.csv": csv_text.encode(),
        f"{rid}.mat": mat_bytes({"t": t, "x": x, "y": y, "lambda": lam, "info": info}),
        f"{rid}.npz": npz_bytes({"t": t, "x": x, "y": y, "lambda": lam, "info": json.dumps(info)}),
    }
    raw_files = sorted(os.listdir(src))
    raw = {f"raw/{name}": open(os.path.join(src, name), "rb").read() for name in raw_files}
    text = readme(rec, raw_files).encode("utf-8")

    for name, data in files.items():
        with open(os.path.join(OUT, name), "wb") as f:
            f.write(data)
    with zipfile.ZipFile(os.path.join(OUT, f"{rid}.zip"), "w") as zf:
        zip_entry(zf, f"{rid}/README.txt", text)
        for name, data in {**files, **raw}.items():
            zip_entry(zf, f"{rid}/{name}", data)

    dt = np.median(np.diff(t))
    print(
        f"{rid}: {len(t)} samples, {1 / dt / 1e6:g} MS/s, {(t[-1] - t[0] + dt) * 1e6:g} us, "
        f"max|x|/lambda = {np.max(np.abs(x)) / lam:.2f}"
    )
    return files, raw, text


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(ROOT, "_data", "signals.yaml"), encoding="utf-8") as f:
        records = yaml.safe_load(f)

    overview = [
        "Measured modulo ADC signals, single-channel records",
        "Modulo ADC Research, Brunel University of London",
        URL,
        "",
        "Each record contains the input and the folded output of the modulo ADC",
        "prototype, captured simultaneously on two oscilloscope channels.",
        "Each folder has its own README.txt.",
        "",
    ]
    with zipfile.ZipFile(os.path.join(OUT, ARCHIVE + ".zip"), "w") as zf:
        for rec in records:
            files, raw, text = build_record(rec)
            zip_entry(zf, f"{ARCHIVE}/{rec['id']}/README.txt", text)
            for name, data in {**files, **raw}.items():
                zip_entry(zf, f"{ARCHIVE}/{rec['id']}/{name}", data)
            overview += [rec["id"], *("  " + line for line in describe(rec)), ""]
        overview += [f"License   {LICENSE}", f"Citation  {CITATION}", ""]
        zip_entry(zf, f"{ARCHIVE}/README.txt", "\n".join(overview).encode("utf-8"))

    for name in sorted(os.listdir(OUT)):
        print(f"  data/files/{name}  {os.path.getsize(os.path.join(OUT, name)) / 1024:.0f} KB")


if __name__ == "__main__":
    main()
