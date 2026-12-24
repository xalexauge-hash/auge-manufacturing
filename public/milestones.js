(() => {
  for (const image of document.querySelectorAll('.milestone-portrait img')) {
    // Keep the frame and initials in place even if the portrait cannot load.
    const showInitials = () => { image.style.visibility = 'hidden'; };
    image.addEventListener('error', showInitials, {once: true});
    if (image.complete && !image.naturalWidth) showInitials();
  }
  const profiles = Array.from(document.querySelectorAll('.milestone-profile'), profile => ({
    list: profile.querySelector('.milestone-list'),
    steps: [...profile.querySelectorAll('.milestone-list li')],
    controls: [...profile.querySelectorAll('.milestone-controls a')]
  }));
  function update() {
    scheduled = false;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const line = Math.max(164, window.innerHeight * .52);
    for (const {list, steps, controls} of profiles) {
      const box = list.getBoundingClientRect();
      let active = 0;
      steps.forEach((step, i) => {
        if (atEnd || step.getBoundingClientRect().top <= line) active = i;
      });
      // The first and last anchors may not have enough scroll room to
      // reach the reading line. Honour direct jumps at either boundary.
      if (window.scrollY < 24) active = 0;
      if (atEnd || window.scrollY < 24) {
        const target = steps.findIndex(step => '#' + step.id === location.hash);
        if (target >= 0) {
          const top = steps[target].getBoundingClientRect().top;
          if (top > 90 && top < window.innerHeight - 40) active = target;
        }
      }
      const y = steps[active].getBoundingClientRect().top - box.top;
      list.style.setProperty('--track', y + 'px');
      steps.forEach((step, i) => {
        step.classList.toggle('is-current', i === active);
        for (const el of [step, controls[i]]) {
          if (i === active) el.setAttribute('aria-current', 'step');
          else el.removeAttribute('aria-current');
        }
      });
    }
  }
  let scheduled = false;
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('hashchange', schedule);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    profiles.forEach(({list}) => observer.observe(list));
  }
  update();
})();
