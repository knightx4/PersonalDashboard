import { describe, expect, it } from 'vitest';
import { attachmentFolderFor, imageExtension, imageFileName, imageSection, numberedName } from './add-image';

describe('putting a picture into a note', () => {
  it('uses the folder that already holds most of the vault\'s attachments', () => {
    expect(
      attachmentFolderFor(['Resources/Attachments/a.webp', 'Resources/Attachments/b.png', 'Bulk/Resources/Attachments/c.webp', 'Notes/d.md']),
    ).toBe('Resources/Attachments');
    expect(attachmentFolderFor(['Deep/Pics/a.png', 'Pics/b.png'])).toBe('Pics');
    expect(attachmentFolderFor([])).toBe('Attachments');
    expect(attachmentFolderFor(['top.png', 'top2.png', 'Pics/b.png'])).toBe('');
  });

  it('names the file so Obsidian can embed it, with the picture\'s own extension', () => {
    expect(imageFileName('innovation_curves.png', 'png')).toBe('innovation_curves.png');
    expect(imageFileName('Curves [v2] #1 | final', 'jpg')).toBe('Curves v2 1 final.jpg');
    expect(imageFileName('  ', 'webp')).toBe('image.webp');
    expect(imageFileName('a/b:c', 'png')).toBe('a b c.png');
    expect(numberedName('curves.png', 1)).toBe('curves.png');
    expect(numberedName('curves.png', 3)).toBe('curves 3.png');
  });

  it('takes the picture types the vault keeps and no others', () => {
    expect(imageExtension('image/png')).toBe('png');
    expect(imageExtension('image/jpeg')).toBe('jpg');
    expect(imageExtension('image/svg+xml')).toBeNull();
    expect(imageExtension('application/pdf')).toBeNull();
  });

  it('writes the heading, the embed and the caption as paragraphs of their own', () => {
    expect(imageSection('Resources/Attachments/c.png', '## Feedback loop', 'Hype pulls in money.')).toBe(
      '## Feedback loop\n\n![[Resources/Attachments/c.png]]\n\nHype pulls in money.',
    );
    expect(imageSection('c.png')).toBe('![[c.png]]');
  });
});
