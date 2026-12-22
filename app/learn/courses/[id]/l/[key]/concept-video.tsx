import { videoPaths, type Video } from '@/lib/learn/courses/video';

/**
 * A concept's video at the top of its page (lib/learn/courses/video.ts). It
 * loads nothing until it is played, so a page that is only read costs no
 * download, and it carries its captions. The narration explains everything
 * the drawings show, so it can be listened to with the screen off.
 */
export function ConceptVideo({ video }: { video: Video }) {
  const paths = videoPaths(video.file);
  return (
    <figure className="space-y-2">
      <video
        controls
        playsInline
        preload="none"
        poster={paths.poster}
        className="aspect-video w-full rounded-card bg-sunken"
        aria-label={`Video: ${video.title}`}
      >
        <source src={paths.src} type="video/mp4" />
        <track kind="captions" src={paths.captions} srcLang="en" label="English" />
      </video>
      <figcaption className="tabular text-small text-ink-muted [overflow-wrap:anywhere]">
        Video · {video.title} · {video.minutes} min
      </figcaption>
    </figure>
  );
}
