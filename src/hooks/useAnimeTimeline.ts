import { useEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import anime from "animejs";

/**
 * Drives an anime.js timeline via Remotion's frame clock.
 * The timeline must be created with autoplay: false and loop: true (for idle animations).
 * @param factory  Called once on mount (and when deps change) to create the timeline
 * @param deps     Re-create timeline when these change (e.g. data props)
 */
export function useAnimeTimeline(
  factory: () => anime.AnimeTimelineInstance,
  deps: unknown[] = []
) {
  const timelineRef = useRef<anime.AnimeTimelineInstance | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  useEffect(() => {
    // Small delay so DOM is fully painted before anime.js queries selectors
    const id = requestAnimationFrame(() => {
      timelineRef.current = factory();
    });
    return () => {
      cancelAnimationFrame(id);
      timelineRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!timelineRef.current) return;
    const ms = (frame / fps) * 1000;
    timelineRef.current.seek(ms % timelineRef.current.duration);
  }, [frame, fps]);
}
