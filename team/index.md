---
title: Team
nav:
  order: 7
  tooltip: About our team
---

{% include section.html background="images/team/banner-team.jpg" dark=true %}

<div class="team-banner" markdown="1">

# Team

</div>

{% include section.html size="wide" %}

<div class="team-layout">

<div class="team-lead">
{% include list.html data="members" component="portrait" filter="role == 'reader'" %}
</div>

<blockquote class="team-quote">
  <p>I love a good joke. Besides nudging my students along with their research, I also nudge everyone to exercise regularly. I hope each of you finishes your PhD with solid research and good health.</p>
  <p>We have no requirements on your previous university and no ranking cut-off. Meeting the formal application requirements of Brunel and the China Scholarship Council (CSC) is enough.</p>
  <p><strong>We always welcome students who love research, stay curious, are keen to learn, and look after their physical and mental health.</strong></p>
  <p class="team-quote-by">Dr Lu Gan</p>
</blockquote>

<div class="team-grid-2">
{% include list.html data="members" component="portrait" filter="name == 'Dr Jiahui Cao'" %}
{% include list.html data="members" component="portrait" filter="name == 'Dr Wenyi Yan'" %}
{% include list.html data="members" component="portrait" filter="name == 'Haoming Xiang'" %}
{% include list.html data="members" component="portrait" filter="name == 'Yutao Jin'" %}
<p class="team-order-note">(Listed by seniority.)</p>
</div>

<figure class="team-wall team-carousel">
  <div class="carousel-frame">
  <div class="carousel-track">
    {% for i in (1..5) %}
    <img class="carousel-slide" src="{{ "images/team/photos/team-photo-" | append: i | append: ".jpg" | relative_url }}" alt="Group photo {{ i }} of 5" {% if i > 1 %}loading="lazy"{% endif %}>
    {% endfor %}
  </div>
  <button class="carousel-prev" type="button" aria-label="Previous photo">&#8249;</button>
  <button class="carousel-next" type="button" aria-label="Next photo">&#8250;</button>
  </div>
  <div class="carousel-dots"></div>
</figure>
</div>

{% include section.html size="wide" %}

<div class="team-reel-section" markdown="1">

## Behind the Scenes

<figure class="team-reel team-carousel">
  <div class="carousel-frame">
  <div class="carousel-track">
    {% for i in (1..5) %}
    <video class="carousel-slide" src="{{ "images/team/videos/team-reel-" | append: i | append: ".mp4" | relative_url }}" poster="{{ "images/team/videos/team-reel-" | append: i | append: ".jpg" | relative_url }}" muted loop playsinline preload="{% if i == 1 %}auto{% else %}none{% endif %}" aria-label="Group photo outtake {{ i }} of 5"></video>
    {% endfor %}
  </div>
  <button class="carousel-prev" type="button" aria-label="Previous video">&#8249;</button>
  <button class="carousel-next" type="button" aria-label="Next video">&#8250;</button>
  </div>
  <div class="carousel-dots"></div>
</figure>

</div>

{% include section.html %}

## Collaborators

- Chongqing University of Posts and Telecommunications, China
- Anhui University, China
- Temple University, USA
