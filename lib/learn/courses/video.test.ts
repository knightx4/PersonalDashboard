import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readVideo, VIDEO_FILES } from './video';

describe('readVideo', () => {
  it('keeps a video the app has', () => {
    const { video, problems } = readVideo(
      { file: 'ccorp-asset-or-stock', title: 'Asset sale or stock sale', minutes: 3 },
      'H.2',
    );
    expect(problems).toEqual([]);
    expect(video).toEqual({ file: 'ccorp-asset-or-stock', title: 'Asset sale or stock sale', minutes: 3 });
  });

  it('refuses a missing file, no title and a length out of range', () => {
    const { video, problems } = readVideo({ file: 'nope', title: '', minutes: 40 }, 'A.1');
    expect(video).toBeNull();
    const all = problems.join('\n');
    expect(all).toMatch(/names nope/);
    expect(all).toMatch(/no title/);
    expect(all).toMatch(/40 minutes/);
  });
});

describe('public/learn-video', () => {
  it.each(VIDEO_FILES)('holds the film, captions and still of %s', (file) => {
    for (const ext of ['mp4', 'vtt', 'jpg'])
      expect(existsSync(join(process.cwd(), 'public/learn-video', `${file}.${ext}`))).toBe(true);
  });
});
