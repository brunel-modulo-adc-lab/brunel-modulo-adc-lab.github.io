---
name: Dr Lu Gan
image: images/members/lu-gan.jpg
role: reader
affiliation: Brunel University of London
aliases:
  - Lu Gan
  - L. Gan
  - L Gan
links:
  linkedin: https://www.linkedin.com/in/lu-gan-461a3611/
  email: lu.gan@brunel.ac.uk
  home-page: https://people.brunel.ac.uk/~eestllg/personal.html
papers: https://people.brunel.ac.uk/~eestllg/publications.html
works:
  - file: 微信图片_20261225084641.jpg
    alt: Tomato slices arranged in a flower with a ring of dark leaves
  - file: 微信图片_20261225084749.jpg
    alt: Four pale roses framed by cucumber crescents
  - file: 微信图片_20261225084753.jpg
    alt: A bouquet of orange and white roses
  - file: 微信图片_20261225084756.jpg
    alt: A cucumber rose surrounded by loops of cucumber peel
  - file: 微信图片_20261225084759.jpg
    alt: Three purple roses on a bed of overlapping purple slices
  - file: 微信图片_20261225084803.jpg
    alt: Two deep red roses framed by curled cucumber ribbons
  - file: 微信图片_20261225084806.jpg
    alt: Three tomato roses inside a ring of cucumber slices
  - file: 微信图片_20261225084810.jpg
    alt: Four yellow roses with clusters of dark leaves
  - file: 微信图片_20261225084813.jpg
    alt: A single pink rose with layers of broad petals
---

Dr Lu Gan is a Reader in Signal and Image Processing in the College of Engineering, Design and Physical Sciences, Brunel University of London.
She received her B.Eng. and M.Eng. degrees from Southeast University, China, in 1998 and 2000, and her Ph.D. from Nanyang Technological University, Singapore, in 2004.
Before joining Brunel in 2008, she held faculty positions at the University of Newcastle, Australia, and the University of Liverpool, UK.

Her research covers fundamental signal processing theory and its applications, including modulo sampling and high-dynamic-range ADCs, compressed sensing and structured sparse signal processing, multirate signal processing, image and video processing, non-destructive testing, sparse antenna arrays and wireless communications.

<div class="member-ack" markdown="1">

## Selected Works

<div class="member-gallery">
  {% for work in page.works %}
    {% assign photo = "images/team/lugan/" | append: work.file | relative_url %}
    <a href="{{ photo }}">
      <img src="{{ photo }}" alt="{{ work.alt | escape }}" loading="lazy">
    </a>
  {% endfor %}
</div>

</div>
