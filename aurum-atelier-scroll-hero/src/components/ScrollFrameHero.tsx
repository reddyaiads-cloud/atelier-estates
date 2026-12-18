import { useEffect, useRef, useState } from 'react';
import './ScrollFrameHero.css';

const FRAME_COUNT = 300;
const CACHE_LIMIT = 20;
const MAX_CONCURRENT_LOADS = 4;
const AHEAD_FRAMES = 14;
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
    let scrollRaf = 0;
    let renderRaf = 0;
    let lastTarget = -1;
    let loadCount = 0;
    const images: (HTMLImageElement | null)[] = Array(FRAME_COUNT).fill(null);
    const requests: (Promise<void> | null)[] = Array(FRAME_COUNT).fill(null);
    const requestTokens: (symbol | null)[] = Array(FRAME_COUNT).fill(null);
    const inFlight: (HTMLImageElement | null)[] = Array(FRAME_COUNT).fill(null);
    const cancelLoad: (() => void)[] = Array(FRAME_COUNT).fill(() => {});
    const loadedIndices = new Set<number>();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const queue: number[] = [];
    let activeLoads = 0;
    let pump = () => {};
    let scheduleRender = () => {};
    let trimCache = () => {};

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
          const isCurrent = requestTokens[index] === token;
          if (isCurrent && success && !cancelled) {
            images[index] = img;
            if (!loadedIndices.has(index)) {
              loadedIndices.add(index);
              setLoaded(++loadCount);
            }
            if (index === 0) setReady(true);
            scheduleRender();
          }
          if (isCurrent) {
            inFlight[index] = null;
            requests[index] = null;
            requestTokens[index] = null;
            cancelLoad[index] = () => {};
          }
          if (isCurrent && success && !cancelled) trimCache();
          resolve();
        };

        cancelLoad[index] = () => {
          img.src = '';
          finish(false);
        };
        img.onload = () => {
          void img.decode().then(() => finish(true), () => finish(true));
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

    scheduleRender = () => {
      if (renderRaf) return;
      renderRaf = window.requestAnimationFrame(() => {
        renderRaf = 0;
        const available = nearestLoadedFrame(targetFrame);
        if (available >= 0 && available !== shownFrame) draw(available);
      });
    };

    trimCache = () => {
      const keep = new Set<number>([targetFrame]);
      for (let distance = 1; keep.size < CACHE_LIMIT; distance++) {
        for (const candidate of [targetFrame - distance, targetFrame + distance]) {
          if (candidate >= 0 && candidate < FRAME_COUNT && images[candidate]) keep.add(candidate);
          if (keep.size >= CACHE_LIMIT) break;
        }
        if (distance > CACHE_LIMIT) break;
      }
      images.forEach((img, index) => {
        if (img && !keep.has(index)) {
          img.src = '';
          images[index] = null;
        }
      });
    };

    pump = () => {
      while (!cancelled && activeLoads < MAX_CONCURRENT_LOADS && queue.length) {
        const index = queue.shift()!;
        if (images[index] || requests[index]) continue;
        activeLoads++;
        void loadFrame(index).finally(() => {
          activeLoads--;
          pump();
        });
      }
    };

    const requestAroundTarget = () => {
      const direction = targetFrame >= lastTarget ? 1 : -1;
      lastTarget = targetFrame;
      const desired: number[] = [targetFrame];
      for (let distance = 1; distance <= AHEAD_FRAMES; distance++) {
        const candidate = targetFrame + direction * distance;
        if (candidate >= 0 && candidate < FRAME_COUNT) desired.push(candidate);
      }
      for (let distance = 1; distance <= 3; distance++) {
        const candidate = targetFrame - direction * distance;
        if (candidate >= 0 && candidate < FRAME_COUNT) desired.push(candidate);
      }
      const wanted = new Set(desired);

      // Drop stale queued work and cancel obsolete in-flight requests.
      for (let i = queue.length - 1; i >= 0; i--) {
        if (!wanted.has(queue[i])) queue.splice(i, 1);
      }
      inFlight.forEach((img, index) => {
        if (img && !wanted.has(index)) cancelLoad[index]();
      });
      for (const index of desired) {
        if (!images[index] && !requests[index] && !queue.includes(index)) queue.push(index);
      }
      trimCache();
      pump();
    };

    const updateTarget = () => {
      scrollRaf = 0;
      const section = sectionRef.current;
      if (!section) return;
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / travel));
      const nextTarget = reducedMotion ? 0 : Math.round(progress * (FRAME_COUNT - 1));
      if (nextTarget !== targetFrame) {
        targetFrame = nextTarget;
        scheduleRender();
        requestAroundTarget();
      }
    };

    const onScroll = () => {
      if (!scrollRaf) scrollRaf = window.requestAnimationFrame(updateTarget);
    };
    const onResize = () => {
      if (shownFrame >= 0) draw(shownFrame);
      onScroll();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    onScroll();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(scrollRaf);
      window.cancelAnimationFrame(renderRaf);
      inFlight.forEach((img, index) => {
        if (img) cancelLoad[index]();
      });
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
