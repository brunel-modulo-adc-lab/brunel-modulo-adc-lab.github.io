---
title: Data
toc: true
nav:
  order: 5
  tooltip: Measured modulo ADC signals
---

# Data

We release measured signals from our modulo ADC prototype for the development and evaluation of recovery algorithms.
Each record contains the input and the folded output of the analog folding circuit, captured simultaneously on two channels of an oscilloscope.
This first release contains four single-channel records, and further records, including multi-channel records, will be added.

{% include section.html %}

## Download

<div class="data-actions">
{% include button.html link="data/files/brunel-modulo-adc-single-channel.zip" text="Download all records (ZIP)" icon="fa-solid fa-download" tooltip="Signals and oscilloscope files of all records" %}
</div>

<div class="file-links">
  <span>Individual records</span>
{%- for rec in site.data.signals %}
  <a href="{{ 'data/files/' | append: rec.id | append: '.zip' | relative_url }}" download data-tooltip="{{ rec.signal }}, λ = {{ rec.lambda }} V"><i class="icon fa-solid fa-file-zipper"></i>{{ rec.id }}</a>
{%- endfor %}
</div>

Each archive contains the signals as CSV, MAT and NPZ files, a README with the parameters of the record, and the original oscilloscope files.
The data are released under the [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) license.
If you use them, please cite [An FPGA-Calibrated Modulo ADC for High-Dynamic-Range Signal Acquisition](https://doi.org/10.1109/OJCAS.2026.3694303) (IEEE Open Journal of Circuits and Systems, 2026).

{% include section.html %}

## Example

The code below recovers record S02 offline.
Each folded sample is shifted by the multiple of 2λ that brings it closest to the median of the preceding recovered samples, and a median filter then removes the samples captured during a fold.
This method relies on the oversampling factor of 125 of the record, and the methods on our [Algorithms](../algorithms/) page operate at lower sampling rates.

<div class="code-tabs" markdown="1">

```python
import numpy as np
from urllib.request import urlopen
from scipy.ndimage import median_filter

url = "https://brunel-modulo-adc-lab.github.io/data/files/S02.csv"
t, x, y = np.loadtxt(urlopen(url), delimiter=",", skiprows=1, unpack=True)
lam = 0.36                                   # folding threshold (V)

k = np.zeros(len(y))                         # folding integer
x_hat = y.copy()
for n in range(1, len(y)):
    m = np.median(x_hat[max(n - 7, 0):n])    # median of the preceding samples
    k[n] = np.round((m - y[n]) / (2 * lam))
    x_hat[n] = y[n] + 2 * lam * k[n]

x_hat = median_filter(x_hat, size=5, mode="nearest")  # samples taken during a fold
x_hat += np.mean(x - x_hat)                  # recovery is unique up to a constant

import matplotlib.pyplot as plt
plt.plot(t * 1e6, x, lw=6, alpha=0.3, label="input")
plt.plot(t * 1e6, y, lw=1, label="folded output")
plt.plot(t * 1e6, x_hat, label="recovered")
plt.xlabel("Time (µs)"); plt.ylabel("Voltage (V)"); plt.legend(); plt.show()
```

```matlab
url = 'https://brunel-modulo-adc-lab.github.io/data/files/S02.csv';
d = readmatrix(websave('S02.csv', url));
t = d(:, 1); x = d(:, 2); y = d(:, 3);
lambda = 0.36;                               % folding threshold (V)

k = zeros(size(y));                          % folding integer
xh = y;
for n = 2:numel(y)
    m = median(xh(max(n - 7, 1):n - 1));     % median of the preceding samples
    k(n) = round((m - y(n)) / (2 * lambda));
    xh(n) = y(n) + 2 * lambda * k(n);
end

xh = movmedian(xh, 5);                       % samples taken during a fold
xh = xh + mean(x - xh);                      % recovery is unique up to a constant

plot(t * 1e6, x, 'LineWidth', 6); hold on
plot(t * 1e6, y); plot(t * 1e6, xh)
xlabel('Time (\mus)'); ylabel('Voltage (V)'); legend('input', 'folded output', 'recovered')
```

</div>

<div class="wave-card">
  <div class="unfold-demo" data-record="S02" data-lambda="0.36" data-csv="{{ 'data/files/S02.csv' | relative_url }}">
    <noscript><p class="wave-status">The figure requires JavaScript.</p></noscript>
  </div>
</div>
<p class="wave-caption">Record S02 recovered in the browser with the code above.</p>
