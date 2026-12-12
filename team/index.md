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
<div class="team-members">

<div class="center">
{% include list.html data="members" component="portrait" filter="role == 'reader'" %}
</div>

<div class="center team-grid-2">
{% include list.html data="members" component="portrait" filter="name == 'Dr Jiahui Cao'" %}
{% include list.html data="members" component="portrait" filter="name == 'Wenyi Yan'" %}
{% include list.html data="members" component="portrait" filter="name == 'Haoming Xiang'" %}
{% include list.html data="members" component="portrait" filter="name == 'Yutao Jin'" %}
</div>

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

{% include section.html %}

## Behind the Scenes

<figure class="team-reel team-carousel">
  <div class="carousel-frame">
  <div class="carousel-track">
    {% for i in (1..5) %}
    <video class="carousel-slide" src="{{ "images/team/videos/team-pose-" | append: i | append: ".mp4" | relative_url }}" poster="{{ "images/team/videos/team-pose-" | append: i | append: ".jpg" | relative_url }}" muted loop playsinline preload="{% if i == 1 %}auto{% else %}none{% endif %}" aria-label="Group photo outtake {{ i }} of 5"></video>
    {% endfor %}
  </div>
  <button class="carousel-prev" type="button" aria-label="Previous video">&#8249;</button>
  <button class="carousel-next" type="button" aria-label="Next video">&#8250;</button>
  </div>
  <div class="carousel-dots"></div>
</figure>

{% include section.html %}

## Collaborators

- Chongqing University of Posts and Telecommunications, China
- Anhui University, China
- Temple University, USA
