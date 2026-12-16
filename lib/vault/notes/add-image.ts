import { attachmentMimeType, folderOf, type AttachmentMimeType } from '@/lib/vault/paths';

/**
 * Putting a picture into a vault note (add_vault_image, lib/dash/vault-writes.ts).
 *
 * On 20 November 2026 Maya drew a diagram in a chat and the person asked for
 * it in their "Innovation curves" note. The picture was kept in the
 * attachments bucket, but Dash could only commit text to the vault, so the
 * hand-off failed. The write now commits the picture's bytes into the vault's
 * own attachments folder and embeds it in the note, so Obsidian shows it.
 *
 * Pure: which folder, which file name and what text goes into the note. The
 * reading and committing are in the write.
 */

/** The picture types a note can embed and the sync keeps (lib/vault/paths.ts). */
const IMAGE_EXTENSION: Partial<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

/** The folder used when the vault holds no attachments yet: Obsidian's own name for it. */
export const DEFAULT_ATTACHMENT_FOLDER = 'Attachments';

/** The extension a picture is committed under, or null for a type a note cannot embed. */
export function imageExtension(contentType: string): string | null {
  return IMAGE_EXTENSION[contentType.toLowerCase()] ?? null;
}

/**
 * The folder the vault keeps its attachments in: the one that already holds
 * most of them, so a new picture sits beside the rest (the person's vault keeps
 * them in Resources/Attachments, which Obsidian's settings name). A tie goes
 * to the shallower folder, then the earlier name. With none, Attachments.
 */
export function attachmentFolderFor(paths: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const path of paths) {
    if (!attachmentMimeType(path)) continue;
    const folder = folderOf(path);
    counts.set(folder, (counts.get(folder) ?? 0) + 1);
  }
  const ranked = [...counts.entries()].sort(
    ([a, countA], [b, countB]) => countB - countA || a.split('/').length - b.split('/').length || a.localeCompare(b),
  );
  return ranked.length > 0 ? ranked[0][0] : DEFAULT_ATTACHMENT_FOLDER;
}

/**
 * A file name Obsidian can embed: the characters it will not take in a link
 * (`[ ] # ^ |`) and those a path cannot hold are dropped, and the extension is
 * the picture's own. An empty name becomes "image".
 */
export function imageFileName(wanted: string, extension: string): string {
  const stem = wanted
    .trim()
    .replace(/\.(png|jpe?g|gif|webp)$/i, '')
    .replace(/[[\]#^|\\/:*?"<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
    .trim();
  return `${stem || 'image'}.${extension}`;
}

/** The nth name to try when the first is taken: "curves.png", "curves 2.png", "curves 3.png". */
export function numberedName(fileName: string, n: number): string {
  if (n <= 1) return fileName;
  const dot = fileName.lastIndexOf('.');
  return `${fileName.slice(0, dot)} ${n}${fileName.slice(dot)}`;
}

/** The vault path a picture goes to. */
export function imagePath(folder: string, fileName: string): string {
  return folder ? `${folder}/${fileName}` : fileName;
}

/**
 * What is added at the note's foot: an optional heading, the embed and an
 * optional caption, each a paragraph of its own. The embed names the whole
 * vault path, so a picture of the same name elsewhere is never shown instead.
 */
export function imageSection(path: string, heading?: string, caption?: string): string {
  const parts: string[] = [];
  const title = heading?.replace(/^#+\s*/, '').replace(/\s+/g, ' ').trim();
  if (title) parts.push(`## ${title}`);
  parts.push(`![[${path}]]`);
  const below = caption?.replace(/\r\n/g, '\n').trim();
  if (below) parts.push(below);
  return parts.join('\n\n');
}

/** Whether a stored file's type is one the vault keeps as a picture. */
export function isVaultImageType(contentType: string): contentType is AttachmentMimeType {
  return imageExtension(contentType) !== null;
}
