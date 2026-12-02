import { useEffect, useRef } from 'react';
import { boatColors, drawStoryBoat } from '@/lib/story-boat-art';

/** Dock boat drawn on a transparent canvas so the world's own water surrounds it. */
export function StoryBoat() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current, ctx = element?.getContext('2d');
    if (!element || !ctx) return;
    const colors = boatColors(element);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const frame = (time: number) => {
      ctx.clearRect(0, 0, element.width, element.height);
      drawStoryBoat(ctx, 60, 78, reduced ? 0 : time / 1000, false, colors);
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    frame(0);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas width={120} height={108} aria-label="Segelboot am Steg" />;
}