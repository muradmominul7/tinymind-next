"use client";

import { useEffect } from "react";

// Slider of the landing page content (dots, arrows on wide screens, autoplay with data-autoplay="milliseconds").
// The slides are plain HTML from the admin editor, so this works on the page after it is shown.
// The code is the one of the old Blade page, unchanged apart from the guard that stops it from running twice.
export default function LandingSlider() {
  useEffect(() => {
          // ---- স্লাইডার: ডট, তীর (ডেস্কটপে) ও অটোপ্লে (data-autoplay="মিলিসেকেন্ড") ----
          (function() {
              var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

              document.querySelectorAll('.lp-slider').forEach(function(slider) {
                  if (slider.dataset.lpInit) {
                      return;
                  }

                  slider.dataset.lpInit = '1';

                  var track = slider.querySelector('.lp-slider-track');

                  if (!track) {
                      return;
                  }

                  var slides = Array.prototype.slice.call(track.children);

                  if (slides.length < 2) {
                      return;
                  }

                  var current = 0;
                  var timer = null;
                  var interval = parseInt(slider.getAttribute('data-autoplay'), 10) || 0;

                  function go(i) {
                      i = Math.max(0, Math.min(slides.length - 1, i));
                      track.scrollTo({
                          left: slides[i].offsetLeft,
                          behavior: 'smooth'
                      });
                  }

                  var dotsBox = document.createElement('div');
                  dotsBox.className = 'lp-slider-dots';

                  var dots = slides.map(function(slide, i) {
                      var dot = document.createElement('button');
                      dot.type = 'button';
                      dot.setAttribute('aria-label', String(i + 1));
                      dot.addEventListener('click', function() {
                          go(i);
                      });
                      dotsBox.appendChild(dot);

                      return dot;
                  });

                  slider.appendChild(dotsBox);

                  ['prev', 'next'].forEach(function(dir) {
                      var arrow = document.createElement('button');
                      arrow.type = 'button';
                      arrow.className = 'lp-slider-arrow ' + dir;
                      arrow.setAttribute('aria-label', dir);
                      arrow.textContent = dir === 'prev' ? '‹' : '›';
                      arrow.addEventListener('click', function() {
                          go(current + (dir === 'prev' ? -1 : 1));
                      });
                      slider.appendChild(arrow);
                  });

                  function update() {
                      var best = 0;
                      var min = Infinity;

                      slides.forEach(function(slide, i) {
                          var distance = Math.abs(slide.offsetLeft - track.scrollLeft);

                          if (distance < min) {
                              min = distance;
                              best = i;
                          }
                      });

                      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) {
                          best = slides.length - 1;
                      }

                      current = best;
                      dots.forEach(function(dot, i) {
                          dot.classList.toggle('on', i === best);
                      });

                      // সব স্লাইড একসাথে দেখা গেলে ডট/তীর লুকানো
                      slider.classList.toggle('lp-slider-fit', track.scrollWidth <= track.clientWidth + 2);
                  }

                  track.addEventListener('scroll', function() {
                      window.requestAnimationFrame(update);
                  }, {
                      passive: true
                  });
                  window.addEventListener('resize', update);
                  update();

                  if (interval > 0 && !reduceMotion) {
                      var start = function() {
                          stop();
                          timer = setInterval(function() {
                              go(current + 1 >= slides.length ? 0 : current + 1);
                          }, interval);
                      };
                      var stop = function() {
                          if (timer) {
                              clearInterval(timer);
                              timer = null;
                          }
                      };

                      slider.addEventListener('touchstart', stop, {
                          passive: true
                      });
                      slider.addEventListener('mouseenter', stop);
                      slider.addEventListener('mouseleave', start);
                      start();
                  }
              });
          })();
  }, []);

  return null;
}
