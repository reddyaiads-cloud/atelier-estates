import { useEffect, useRef, useState } from 'react';
import './ScrollFrameHero.css';

const FRAME_COUNT = 139;
const INITIAL_FRAMES = 30;
const framePath = (index: number) => `${import.meta.env.BASE_URL}frames/frame_${String(index).padStart(4, '0')}.jpg`;

export function ScrollFrameHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>(Array(FRAME_COUNT).fill(null));
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let targetFrame = 0;
    let shownFrame = -1;
    const images = imagesRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const loadFrame = (index: number) => new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          images[index] = img;
          setLoaded((count) => count + 1);
          if (index === 0) setReady(true);
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = framePath(index + 1);
    });

    const draw = (index: number) => {
      const canvas = canvasRef.current;
      const img = images[index];
      if (!canvas || !img) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelWidth = Math.round(width * dpr);
      const pixelHeight = Math.round(height * dpr);
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const drawWidth = img.naturalWidth * scale;
      const drawHeight = img.naturalHeight * scale;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      shownFrame = index;
    };

    const onResize = () => draw(shownFrame < 0 ? 0 : shownFrame);
    const onScroll = () => {
      if (reducedMotion) return;
      const section = sectionRef.current;
      if (!section) return;
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / travel));
      targetFrame = Math.round(progress * (FRAME_COUNT - 1));
    };

    let raf = 0;
    const animate = () => {
      let available = targetFrame;
      while (available > 0 && !images[available]) available--;
      if (available !== shownFrame) draw(available);
      raf = window.requestAnimationFrame(animate);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();
    raf = window.requestAnimationFrame(animate);

    const loadAll = async () => {
      for (let i = 0; i < Math.min(INITIAL_FRAMES, FRAME_COUNT); i++) await loadFrame(i);
      for (let i = INITIAL_FRAMES; i < FRAME_COUNT; i++) await loadFrame(i);
    };
    void loadAll();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="ag-scroll-hero"
      aria-label="A cinematic view of an Indian wedding celebration venue"
    >
      <div className="ag-scroll-hero__sticky">
        <canvas ref={canvasRef} className="ag-scroll-hero__canvas" aria-hidden="true" />
        {!ready && <div className="ag-scroll-hero__loading">Loading celebration…</div>}
        <div className="ag-scroll-hero__progress" aria-live="polite">
          {loaded < FRAME_COUNT && `${Math.round((loaded / FRAME_COUNT) * 100)}%`}
        </div>
        <div className="ag-scroll-hero__caption">
          <span>Moments, made magnificent</span>
        </div>
      </div>
    </section>
  );
}
