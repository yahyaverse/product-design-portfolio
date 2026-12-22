// Plays the snow cat at the bottom of the page.
// Without this file, visitors still see the still picture (assets/snow-cat.png).
const scene = document.querySelector('.snow-cat');
const video = scene.querySelector('video');
const button = scene.querySelector('button');
const stillPicture = video.poster;

// Start playing, unless the visitor has asked their device to reduce motion.
let wantsMotion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let isVisible = false;

function update() {
  button.textContent = wantsMotion ? 'Pause' : 'Play';
  button.setAttribute('aria-label', `${button.textContent} snow cat animation`);
  if (!wantsMotion || !isVisible) {
    video.pause();
    return;
  }
  video.play().catch((error) => {
    // Some phones block autoplay in low power mode: go back to the still picture.
    if (error.name !== 'NotAllowedError') return;
    wantsMotion = false;
    video.poster = stillPicture;
    update();
  });
}

button.addEventListener('click', () => {
  wantsMotion = !wantsMotion;
  update();
});
button.hidden = false;
update();

// Download the video only when the visitor gets close to it.
const loader = new IntersectionObserver((entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  loader.disconnect();
  if (!wantsMotion) return;
  video.removeAttribute('poster'); // begin on the empty hill, not the still picture
  video.preload = 'auto';
}, { rootMargin: '600px' });
loader.observe(scene);

// Play only while the scene can be seen.
new IntersectionObserver((entries) => {
  isVisible = entries.at(-1).isIntersecting;
  update();
}, { threshold: 0.3 }).observe(scene);
