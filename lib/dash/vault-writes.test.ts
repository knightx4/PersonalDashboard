import { describe, expect, it } from 'vitest';
import { VAULT_CHANGE_KINDS, VAULT_FILE_KINDS } from '@/lib/ask/vault-changes';
import { MAYA_QUESTION_MAX } from '@/lib/vault/maya/thought-model';
import { readVaultUndo, undoVaultWrite } from '@/lib/vault/notes/undo';
import { parseQuickSections, withQuickSections } from '@/lib/vault/notes/quick-sections';
import { fakeSchemaDb, type FakeTables } from '../../tests/stubs/fake-schema-db';
import { fakeVaultNotes } from '../../tests/stubs/fake-vault-notes';
import { QUESTION_MAX, VAULT_WRITES, runVaultWrite, type VaultMade, type VaultWriteEnv } from './vault-writes';

/**
 * The Vault writes an agent makes (plan #1894.9.3): each reads its row by id
 * and the person's user id (the connector runs them with no row level
 * security), and a note change keeps what its Undo needs to commit it back.
 */

const ME = '00000000-0000-4000-8000-0000000000aa';
const SOMEONE = '00000000-0000-4000-8000-0000000000bb';
const NOTE = '11111111-1111-4111-8111-111111111111';
const QUICK = '22222222-2222-4222-8222-222222222222';
const THEME = '33333333-3333-4333-8333-333333333333';
const THREAD = '44444444-4444-4444-8444-444444444444';
const COURSE = '55555555-5555-4555-8555-555555555555';

function setup(tables: FakeTables = {}) {
  const rows = (tables['obsidian.notes'] ??= []);
  const vault = fakeVaultNotes(rows, ME);
  rows.push(vault.note(NOTE, 'Home/Flat.md', '# Flat\n\nThe boiler is due a service.\n', 'b-flat'));
  rows.push(
    vault.note(
      QUICK,
      'Quick note triage.md',
      withQuickSections('', [
        { id: 'qn-ana', capturedAt: '2026-10-09T08:00:00.000Z', heading: '9 October 2026, 8:00 AM', text: 'Call Ana about the lease' },
        { id: 'qn-kite', capturedAt: '2026-10-09T09:00:00.000Z', heading: '9 October 2026, 9:00 AM', text: 'Buy a kite' },
      ]),
      'b-quick',
    ),
  );
  const db = fakeSchemaDb(tables);
  const uploads: string[] = [];
  const you = db('you');
  Object.assign(you, {
    storage: {
      from: () => ({
        upload: async (path: string) => {
          uploads.push(path);
          return { data: { path }, error: null };
        },
        remove: async () => ({ data: [], error: null }),
      }),
    },
  });
  const env: VaultWriteEnv = { userId: ME, vault: db('obsidian'), core: db('core'), you, notes: vault.ports };
  return { env, rows, vault, uploads, tables };
}

const write = (name: string) => VAULT_WRITES.find((entry) => entry.name === name)!;

async function made(env: VaultWriteEnv, name: string, input: Record<string, unknown>): Promise<VaultMade> {
  const result = await runVaultWrite(write(name), env, input);
  if ('ok' in result) throw new Error(result.error);
  return result;
}

async function refused(env: VaultWriteEnv, name: string, input: Record<string, unknown>): Promise<string> {
  const result = await runVaultWrite(write(name), env, input);
  if (!('ok' in result)) throw new Error(`${name} was not refused`);
  return result.error;
}

/** Undo a note change from what it kept, as Home's Undo does. */
async function undo(env: VaultWriteEnv, change: VaultMade) {
  const kept = readVaultUndo(change.undo);
  if (!kept) throw new Error('nothing kept');
  return undoVaultWrite(env.notes, change.subjectRef.split(':')[1], change.undo!.vault_blob_sha as string, kept);
}

describe('the Vault writes', () => {
  it('are the kinds Ask keeps them under, in order', () => {
    expect(VAULT_WRITES.map((entry) => entry.name)).toEqual([...VAULT_CHANGE_KINDS]);
    expect(QUESTION_MAX).toBe(MAYA_QUESTION_MAX);
  });

  it('writes a note in the Inbox and takes it out again', async () => {
    const { env, rows, vault } = setup();
    const change = await made(env, 'write_vault_note', { title: 'Lease', body: 'Renewal is in March.' });
    expect(change).toMatchObject({ kind: 'write_vault_note', op: 'insert', summary: 'Dash wrote the note "Lease" in the vault\'s Inbox.' });
    expect(rows.find((row) => row.path === 'Inbox/Lease.md')).toMatchObject({ body: 'Renewal is in March.\n' });
    expect(await undo(env, change)).toEqual({ ok: true });
    expect(rows.find((row) => row.path === 'Inbox/Lease.md')?.deleted_at).not.toBeNull();
    expect(vault.commits.at(-1)).toMatch(/^delete Inbox\/Lease\.md/);
  });

  it('adds to the foot of a note, and the Undo commits the old text back', async () => {
    const { env, rows } = setup();
    const change = await made(env, 'edit_vault_note', { note_ref: NOTE, append: 'Booked for 3 November.' });
    expect(change.summary).toBe('Dash added to the foot of the note "Flat".');
    expect(rows.find((row) => row.id === NOTE)?.body).toBe('# Flat\n\nThe boiler is due a service.\n\nBooked for 3 November.\n');
    expect(await undo(env, change)).toEqual({ ok: true });
    expect(rows.find((row) => row.id === NOTE)?.body).toBe('# Flat\n\nThe boiler is due a service.\n');
  });

  it('saves a picture from a thread into the attachments folder and embeds it at the note\'s foot', async () => {
    const IMAGE = '88888888-8888-4888-8888-888888888888';
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    const { env, rows, vault } = setup({
      'core.attachments': [
        { id: '99999999-9999-4999-8999-999999999999', user_id: ME, path: `${ME}/old-curves.png`, name: 'curves.png', content_type: 'image/png', size_bytes: 4, created_at: '2026-11-01T00:00:00Z' },
        { id: IMAGE, user_id: ME, path: `${ME}/new-curves.png`, name: 'curves.png', content_type: 'image/png', size_bytes: 4, created_at: '2026-11-20T00:00:00Z' },
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', user_id: SOMEONE, path: `${SOMEONE}/x.png`, name: 'theirs.png', content_type: 'image/png', size_bytes: 4, created_at: '2026-11-20T00:00:00Z' },
        { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', user_id: ME, path: `${ME}/menu.pdf`, name: 'menu.pdf', content_type: 'application/pdf', size_bytes: 4, created_at: '2026-11-20T00:00:00Z' },
      ],
      'obsidian.attachments': [
        { user_id: ME, path: 'Resources/Attachments/a.webp' },
        { user_id: ME, path: 'Resources/Attachments/b.webp' },
        { user_id: ME, path: 'Bulk/Resources/Attachments/c.webp' },
      ],
    });
    const downloaded: string[] = [];
    Object.assign(env.core, {
      storage: {
        from: (bucket: string) => ({
          download: async (path: string) => {
            downloaded.push(`${bucket}:${path}`);
            return { data: new Blob([png]), error: null };
          },
        }),
      },
    });

    const change = await made(env, 'add_vault_image', {
      note_ref: NOTE,
      image: 'curves.png',
      heading: 'Feedback loop',
      caption: 'Hype pulls in money.',
    });

    expect(downloaded).toEqual([`attachments:${ME}/new-curves.png`]);
    expect([...vault.files.keys()]).toEqual(['Resources/Attachments/curves.png']);
    expect(vault.files.get('Resources/Attachments/curves.png')).toEqual(png);
    expect(rows.find((row) => row.id === NOTE)?.body).toBe(
      '# Flat\n\nThe boiler is due a service.\n\n## Feedback loop\n\n![[Resources/Attachments/curves.png]]\n\nHype pulls in money.\n',
    );
    expect(change).toMatchObject({ kind: 'add_vault_image', op: 'update' });
    expect(change.summary).toContain('Resources/Attachments/curves.png');

    // The Undo takes the note's text back.
    expect(await undo(env, change)).toEqual({ ok: true });
    expect(rows.find((row) => row.id === NOTE)?.body).toBe('# Flat\n\nThe boiler is due a service.\n');

    // A second picture of the same name takes the next one, by its ref this time.
    await made(env, 'add_vault_image', { note_ref: NOTE, image: `core.attachments:${IMAGE}` });
    expect([...vault.files.keys()]).toEqual(['Resources/Attachments/curves.png', 'Resources/Attachments/curves 2.png']);
    expect(rows.find((row) => row.id === NOTE)?.body).toMatch(/\n\n!\[\[Resources\/Attachments\/curves 2\.png\]\]\n$/);

    expect(await refused(env, 'add_vault_image', { note_ref: NOTE, image: 'theirs.png' })).toMatch(/No picture of theirs/);
    expect(await refused(env, 'add_vault_image', { note_ref: NOTE, image: 'menu.pdf' })).toMatch(/not a PNG, JPEG, GIF or WebP/);
    expect(await refused(env, 'add_vault_image', { note_ref: NOTE })).toMatch(/image is missing/);
  });

  it('finds the note by its path as well as its id, as a lookup shows both', async () => {
    const { env, rows } = setup();
    const body = () => rows.find((row) => row.id === NOTE)?.body;
    await made(env, 'edit_vault_note', { note_ref: 'Home/Flat.md', append: 'One.' });
    await made(env, 'edit_vault_note', { note_ref: 'Home/Flat', append: 'Two.' });
    await made(env, 'edit_vault_note', { note_ref: `obsidian.notes:${NOTE}`, append: 'Three.' });
    expect(body()).toBe('# Flat\n\nThe boiler is due a service.\n\nOne.\n\nTwo.\n\nThree.\n');
    expect(await refused(env, 'edit_vault_note', { note_ref: 'Home/Boat.md', append: 'x' })).toMatch(/No note of theirs is at the path "Home\/Boat.md"/);
    rows.find((row) => row.id === NOTE)!.user_id = SOMEONE;
    expect(await refused(env, 'edit_vault_note', { note_ref: 'Home/Flat.md', append: 'x' })).toMatch(/No note of theirs/);
  });

  it('finds a nested note by its title when a connected app drops the folder', async () => {
    const { env, rows, vault } = setup();
    const IDEAS = '66666666-6666-4666-8666-666666666666';
    rows.push(vault.note(IDEAS, 'Inbox/tenex ideas.md', '# tenex ideas\n\nShip the agent.\n', 'b-ideas'));
    const change = await made(env, 'edit_vault_note', { note_ref: 'tenex ideas', append: 'And the eval.' });
    expect(change.summary).toBe('Dash added to the foot of the note "tenex ideas".');
    expect(rows.find((row) => row.id === IDEAS)?.body).toBe('# tenex ideas\n\nShip the agent.\n\nAnd the eval.\n');
  });

  it('refuses a bare title two notes share, naming both paths', async () => {
    const { env, rows, vault } = setup();
    rows.push(vault.note('66666666-6666-4666-8666-666666666666', 'Inbox/Plans.md', '# Plans\n\nOne.\n', 'b-one'));
    rows.push(vault.note('77777777-7777-4777-8777-777777777777', 'Work/Plans.md', '# Plans\n\nTwo.\n', 'b-two'));
    const error = await refused(env, 'edit_vault_note', { note_ref: 'Plans', append: 'x' });
    expect(error).toMatch(/More than one note of theirs is titled "Plans"/);
    expect(error).toContain('Inbox/Plans.md');
    expect(error).toContain('Work/Plans.md');
  });

  it('syncs and appends to the new text when the note changed in Obsidian since the last sync', async () => {
    const { env, rows, vault } = setup();
    vault.editInRepository('Home/Flat.md', '# Flat\n\nThe boiler is due a service.\n\nPlumber called.\n');
    expect(await refused(env, 'edit_vault_note', { note_ref: NOTE, append: 'Booked for 3 November.' })).toMatch(/changed since Dash read it/);
    let synced = 0;
    env.catchUp = async () => {
      synced += 1;
      vault.sync();
    };
    const change = await made(env, 'edit_vault_note', { note_ref: NOTE, append: 'Booked for 3 November.' });
    expect(synced).toBe(1);
    await made(env, 'edit_vault_note', { note_ref: NOTE, append: 'Paid.' });
    expect(synced).toBe(1);
    expect(rows.find((row) => row.id === NOTE)?.body).toBe(
      '# Flat\n\nThe boiler is due a service.\n\nPlumber called.\n\nBooked for 3 November.\n\nPaid.\n',
    );
    expect(await undo(env, change)).toMatchObject({ ok: false });
    expect(change.summary).toBe('Dash added to the foot of the note "Flat".');
  });

  it('refuses a whole new body for a note changed in Obsidian, after syncing it', async () => {
    const { env, rows, vault } = setup();
    vault.editInRepository('Home/Flat.md', '# Flat\n\nPlumber called.\n');
    env.catchUp = async () => vault.sync();
    expect(await refused(env, 'edit_vault_note', { note_ref: NOTE, body: '# Flat\n\nSold.\n' })).toMatch(/had changed in Obsidian.*nothing was changed/);
    expect(rows.find((row) => row.id === NOTE)?.body).toBe('# Flat\n\nPlumber called.\n');
  });

  it('refuses as before when the sync brings nothing newer', async () => {
    const { env, vault } = setup();
    vault.editInRepository('Home/Flat.md', '# Flat\n\nPlumber called.\n');
    env.catchUp = async () => {};
    expect(await refused(env, 'edit_vault_note', { note_ref: NOTE, append: 'x' })).toMatch(/changed since Dash read it/);
  });

  it('refuses an Undo once the note has moved on', async () => {
    const { env, rows } = setup();
    const change = await made(env, 'edit_vault_note', { note_ref: NOTE, body: '# Flat\n\nSold.\n' });
    rows.find((row) => row.id === NOTE)!.blob_sha = 'b-later';
    expect(await undo(env, change)).toEqual({ ok: false, error: 'It has changed since Dash wrote it, so undoing would lose the later change.' });
  });

  it('renames a note and back', async () => {
    const { env, rows } = setup();
    const change = await made(env, 'rename_vault_note', { note_ref: NOTE, name: 'Apartment' });
    expect(change.summary).toBe('Dash renamed the note "Flat" to "Apartment".');
    expect(rows.find((row) => row.id === NOTE)?.path).toBe('Home/Apartment.md');
    expect(await undo(env, change)).toEqual({ ok: true });
    expect(rows.find((row) => row.id === NOTE)?.path).toBe('Home/Flat.md');
  });

  const waiting = (rows: Record<string, unknown>[]) =>
    parseQuickSections(String(rows.find((row) => row.id === QUICK)?.body)).map((section) => section.id);

  it('files a quick note into a note by the start of its text, and the Undo puts both back', async () => {
    const { env, rows } = setup();
    const change = await made(env, 'file_quick_note', { quick_note: 'call ana', into_note_ref: NOTE });
    expect(change).toMatchObject({ op: 'update', subjectRef: `obsidian.notes:${NOTE}` });
    expect(rows.find((row) => row.id === NOTE)?.body).toContain('Call Ana about the lease');
    expect(waiting(rows)).toEqual(['qn-kite']);

    expect(await undo(env, change)).toEqual({ ok: true });
    expect(rows.find((row) => row.id === NOTE)?.body).toBe('# Flat\n\nThe boiler is due a service.\n');
    expect(waiting(rows)).toEqual(['qn-kite', 'qn-ana']);
  });

  it('makes a quick note a note of its own by its id, and the Undo puts its section back', async () => {
    const { env, rows } = setup();
    const change = await made(env, 'file_quick_note', { quick_note: 'qn-ana' });
    expect(change.op).toBe('insert');
    const own = rows.find((row) => row.path === 'Call Ana about the lease.md');
    expect(own?.deleted_at).toBeNull();
    expect(waiting(rows)).toEqual(['qn-kite']);
    expect(await undo(env, change)).toEqual({ ok: true });
    expect(own?.deleted_at).not.toBeNull();
    expect(waiting(rows)).toEqual(['qn-kite', 'qn-ana']);
  });

  it('refuses a note that is not theirs, a quick note it cannot find, and filing into Quick note triage', async () => {
    const { env, rows } = setup();
    rows.find((row) => row.id === NOTE)!.user_id = SOMEONE;
    expect(await refused(env, 'edit_vault_note', { note_ref: NOTE, append: 'x' })).toMatch(/no note of theirs/);
    rows.find((row) => row.id === NOTE)!.user_id = ME;
    expect(await refused(env, 'file_quick_note', { quick_note: 'the boiler' })).toMatch(/No quick note in Quick note triage matches/);
    expect(await refused(env, 'file_quick_note', { quick_note: 'qn-ana', into_note_ref: QUICK })).toMatch(/cannot be filed into Quick note triage/);
    expect(await refused(env, 'edit_vault_note', { note_ref: QUICK, append: 'x' })).toMatch(/file_quick_note/);
  });

  it('renames a theme by its name, and refuses one that is not on the map', async () => {
    const { env } = setup({
      'obsidian.themes': [{ id: THEME, user_id: ME, name: 'Housing', about: null }],
    });
    const change = await made(env, 'rename_theme', { theme: 'housing', name: 'Home' });
    expect(change).toMatchObject({ subjectRef: `obsidian.themes:${THEME}`, before: { name: 'Housing' }, after: { name: 'Home' }, undo: null });
    expect(await refused(env, 'rename_theme', { theme: 'Work', name: 'Jobs' })).toMatch(/No theme/);
  });

  it('rewrites a Maya question found by its note', async () => {
    const { env } = setup({
      'core.conversations': [{ id: THREAD, user_id: ME, voice: 'maya', subject_ref: `obsidian.notes:${NOTE}`, title: 'Is the boiler worth it?' }],
    });
    const change = await made(env, 'rename_maya_question', { note_ref: NOTE, question: '  When to   replace the boiler?' });
    expect(change).toMatchObject({ subjectRef: `core.conversations:${THREAD}`, after: { title: 'When to replace the boiler?' } });
  });

  it('corrects only the course fields given', async () => {
    const { env } = setup({
      'you.courses': [{ id: COURSE, user_id: ME, school: 'Leeds', code: 'CS1', title: 'Programming', term: 'Fall', year: 2019, credits: 3, grade: 'B' }],
    });
    const change = await made(env, 'change_course', { course_ref: COURSE, grade: 'A-', term: '' });
    expect(change.after).toMatchObject({ grade: 'A-', term: null, title: 'Programming', year: 2019, credits: 3 });
    expect(await refused(env, 'change_course', { course_ref: COURSE })).toMatch(/Say what to change/);
  });

  it('keeps a transcript from its text with its courses', async () => {
    const { env, uploads, tables } = setup();
    const change = await made(env, 'save_transcript', {
      school: 'Leeds',
      text: 'CS1 Programming A',
      courses: [{ code: 'CS1', title: 'Programming', grade: 'A', year: 2019 }],
    });
    expect(change).toMatchObject({ kind: 'save_transcript', op: 'insert', summary: 'Dash kept a transcript from Leeds with 1 course on Work & school.' });
    expect(uploads[0]).toMatch(new RegExp(`^${ME}/`));
    expect(tables['you.courses']).toEqual([expect.objectContaining({ title: 'Programming', school: 'Leeds', position: 0 })]);
  });

  it('marks the note kinds as the ones whose Undo is a commit', () => {
    expect(VAULT_FILE_KINDS).toEqual(['write_vault_note', 'edit_vault_note', 'add_vault_image', 'rename_vault_note', 'file_quick_note']);
  });
});
