import { useEffect, useRef, useState } from 'react';
import './ScrollFrameHero.css';

const FRAME_COUNT = 300;
const CACHE_LIMIT = 18;
const framePath = (index: number) => `${import.meta.env.BASE_URL}frames/frame_${String(index).padStart(4, '0')}.jpg`;

export function ScrollFrameHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let targetFrame = 0;
    let shownFrame = -1;
    let raf = 0;
    let renderRaf = 0;
    const images: (HTMLImageElement | null)[] = Array(FRAME_COUNT).fill(null);
    const inFlight: (HTMLImageElement | null)[] = Array(FRAME_COUNT).fill(null);
    const requests: (Promise<void> | null)[] = Array(FRAME_COUNT).fill(null);
    const requestTokens: (symbol | null)[] = Array(FRAME_COUNT).fill(null);
    let loadedCount = 0;
    const loadedIndices = new Set<number>();
    let lastTarget = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const loadFrame = (index: number): Promise<void> => {
      if (images[index] || requests[index]) return requests[index] ?? Promise.resolve();
      const token = Symbol();
      requestTokens[index] = token;
      requests[index] = new Promise<void>((resolve) => {
        const img = new Image();
        let settled = false;
        inFlight[index] = img;
        img.decoding = 'async';
        img.fetchPriority = index === targetFrame ? 'high' : 'low';
        const finish = (success: boolean) => {
          if (settled) return;
          settled = true;
          const isCurrentRequest = requestTokens[index] === token;
          if (success && !cancelled && isCurrentRequest) {
            images[index] = img;
            if (!loadedIndices.has(index)) {
              loadedIndices.add(index);
              loadedCount++;
              setLoaded(loadedCount);
            }
            if (index === 0) setReady(true);
            scheduleRender();
          }
          if (isCurrentRequest) {
            inFlight[index] = null;
            requests[index] = null;
            requestTokens[index] = null;
          }
          if (success && !cancelled && isCurrentRequest) trimCache();
          resolve();
        };
        img.onload = () => {
          void img.decode().catch(() => undefined).then(() => finish(true));
        };
        img.onerror = () => finish(false);
        img.src = framePath(index + 1);
      });
      return requests[index]!;
    };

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
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const drawWidth = img.naturalWidth * scale;
      const drawHeight = img.naturalHeight * scale;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
      shownFrame = index;
    };

    const nearestLoadedFrame = (index: number) => {
      if (images[index]) return index;
      for (let distance = 1; distance < FRAME_COUNT; distance++) {
        const behind = index - distance;
        const ahead = index + distance;
        if (behind >= 0 && images[behind]) return behind;
        if (ahead < FRAME_COUNT && images[ahead]) return ahead;
      }
      return -1;
    };

    const scheduleRender = () => {
      if (renderRaf) return;
      renderRaf = window.requestAnimationFrame(() => {
        renderRaf = 0;
        const available = nearestLoadedFrame(targetFrame);
        if (available >= 0 && available !== shownFrame) draw(available);
      });
    };

    const trimCache = () => {
      const keep = new Set<number>();
      for (let distance = 0; distance < CACHE_LIMIT; distance++) {
        for (const candidate of [targetFrame - distance, targetFrame + distance]) {
          if (candidate >= 0 && candidate < FRAME_COUNT && images[candidate]) keep.add(candidate);
          if (keep.size >= CACHE_LIMIT) break;
        }
        if (keep.size >= CACHE_LIMIT) break;
      }
      images.forEach((img, index) => {
        if (img && !keep.has(index) && !requests[index]) {
          img.src = '';
          images[index] = null;
        }
      });
    };

    const requestAroundTarget = () => {
      // Cancel obsolete network work after a fast fling so bandwidth goes to
      // the frame now under the scroll position.
      inFlight.forEach((img, index) => {
        if (img && Math.abs(index - targetFrame) > 18) {
          inFlight[index] = null;
          requests[index] = null;
          requestTokens[index] = null;
          img.src = '';
        }
      });
      if (!images[targetFrame]) void loadFrame(targetFrame);
      const direction = targetFrame >= lastTarget ? 1 : -1;
      lastTarget = targetFrame;
      for (let distance = 1; distance <= 6; distance++) {
        const ahead = targetFrame + direction * distance;
        const behind = targetFrame - direction * distance;
        if (ahead >= 0 && ahead < FRAME_COUNT && !images[ahead]) void loadFrame(ahead);
        if (behind >= 0 && behind < FRAME_COUNT && distance <= 2 && !images[behind]) void loadFrame(behind);
      }
      trimCache();
    };

    const onResize = () => {
      if (shownFrame >= 0) draw(shownFrame);
    };
    const updateTarget = () => {
      raf = 0;
      if (reducedMotion) return;
      const section = sectionRef.current;
      if (!section) return;
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / travel));
      targetFrame = Math.round(progress * (FRAME_COUNT - 1));
      scheduleRender();
      requestAroundTarget();
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateTarget);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();

    const preload = async () => {
      await loadFrame(0);
      if (!cancelled && !reducedMotion) requestAroundTarget();
    };
    void preload();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
      window.cancelAnimationFrame(renderRaf);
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
