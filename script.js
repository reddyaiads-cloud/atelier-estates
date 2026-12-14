const frame = document.querySelector('#cinema-frame');
const progress = document.querySelector('#progress-bar');
const counter = document.querySelector('#frame-counter');
const sceneNumber = document.querySelector('#scene-number');
const sceneName = document.querySelector('#scene-name');
const cinemaKicker = document.querySelector('#cinema-kicker');
const cinemaTitle = document.querySelector('#cinema-title');
const cinemaIntro = document.querySelector('#cinema-intro');
const cinema = document.querySelector('.cinema');
const frameTotal = 251;
const scenes = [
  { start: 1, label: 'The approach', kicker: '01 / Site + setting', title: 'A quieter kind<br />of <i>extraordinary.</i>', intro: 'Homes shaped by light, landscape, and the art of arrival.', cardTitle: 'A home begins with its setting.', copy: 'Read the land first. The best architecture does not compete with its surroundings; it gives them a clearer voice.', result: 'A sense of arrival' },
  { start: 52, label: 'The threshold', kicker: '02 / Arrival + flow', title: 'Make the first<br />moment <i>matter.</i>', intro: 'A measured sequence of compression, release, and discovery.', cardTitle: 'Circulation becomes experience.', copy: 'Every turn is choreographed. From driveway to threshold, the journey slows the world down and makes room for attention.', result: 'Calmer daily rituals' },
  { start: 104, label: 'Light / material', kicker: '03 / Light + material', title: 'Let the light<br />do the <i>work.</i>', intro: 'Natural materials, carefully placed, made more beautiful by time.', cardTitle: 'Material is a memory in the making.', copy: 'Oak, limestone, linen, and shadow create an interior that feels grounded now—and more personal with every season.', result: 'Warmth that lasts' },
  { start: 156, label: 'The long room', kicker: '04 / Human scale', title: 'Room for the<br /><i>life between.</i>', intro: 'Architecture that supports gathering, solitude, and everything in between.', cardTitle: 'The best rooms hold more than one life.', copy: 'Sightlines connect people without forcing them together. Generous proportions give every member of the household a place to belong.', result: 'Happier shared spaces' },
  { start: 208, label: 'A place to stay', kicker: '05 / Longevity + value', title: 'A home that<br />gets better with <i>you.</i>', intro: 'Enduring design is the rarest kind of luxury.', cardTitle: 'Good design keeps giving back.', copy: 'The result is not simply a beautiful address, but a resilient one: efficient to live in, effortless to host, and ready for the next chapter.', result: '94% referral + repeat clients' },
];
const imageCache = new Map([[1, frame]]);
let currentFrame = 1;
let requestedFrame = 1;
let raf = 0;

function framePath(index) {
  return `public/assets/frames/frame-${String(index).padStart(3, '0')}.jpg`;
}

function loadFrame(index) {
  if (imageCache.has(index)) return imageCache.get(index);
  const image = new Image();
  image.src = framePath(index);
  image.onload = () => {
    if (currentFrame === index) frame.src = image.src;
  };
  imageCache.set(index, image);
  return image;
}

function renderFrame(index) {
  const image = loadFrame(index);
  if (image.complete && image.naturalWidth) frame.src = image.src;
  currentFrame = index;
  counter.textContent = `${String(index).padStart(2, '0')} — ${frameTotal}`;
  progress.style.width = `${(index / frameTotal) * 100}%`;
  const sceneIndex = scenes.reduce((latest, scene, index) => (scene.start <= currentFrame ? index : latest), 0);
  const scene = scenes[sceneIndex];
  cinemaKicker.textContent = scene.kicker;
  cinemaTitle.innerHTML = scene.title;
  cinemaIntro.textContent = scene.intro;
  sceneNumber.textContent = String(sceneIndex + 1).padStart(2, '0');
  sceneName.textContent = scene.label;
}

function updateCinema() {
  const bounds = cinema.getBoundingClientRect();
  const progressValue = Math.min(1, Math.max(0, -bounds.top / (bounds.height - window.innerHeight)));
  requestedFrame = Math.max(1, Math.min(frameTotal, Math.round(progressValue * (frameTotal - 1)) + 1));
  if (requestedFrame !== currentFrame) renderFrame(requestedFrame);
  // Keep a small window warm around the current point in the film.
  [requestedFrame - 2, requestedFrame - 1, requestedFrame + 1, requestedFrame + 2]
    .filter((index) => index > 0 && index <= frameTotal)
    .forEach(loadFrame);
  raf = 0;
}

window.addEventListener('scroll', () => {
  if (!raf) raf = requestAnimationFrame(updateCinema);
}, { passive: true });

for (let i = 1; i <= frameTotal; i += 10) loadFrame(i);
renderFrame(1);

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) entry.target.classList.add('is-visible');
  });
}, { threshold: 0.12 });
document.querySelectorAll('.image-reveal, .listing-card, .story-card').forEach((el) => observer.observe(el));

document.addEventListener('pointermove', (event) => {
  const glow = document.querySelector('.cursor-glow');
  glow.style.left = `${event.clientX}px`;
  glow.style.top = `${event.clientY}px`;
});
