import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from '@/components/ui/button';
import { pressedThis, SubmitButton } from '@/components/ui/submit-button';

/** docs/LATENCY-PENDING.md: a button on the pending tier changes its words while the write runs. */
describe('a pending label', () => {
  it('stands in place of the words while the button is pending', () => {
    const html = renderToStaticMarkup(
      <Button type="submit" pending pendingLabel="Saving…">
        Save
      </Button>,
    );
    expect(html).toContain('Saving…');
    expect(html).not.toContain('>Save<');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('disabled');
  });

  it('is not shown until the button is pending', () => {
    const html = renderToStaticMarkup(
      <Button type="submit" pending={false} pendingLabel="Saving…">
        Save
      </Button>,
    );
    expect(html).toContain('>Save<');
    expect(html).not.toContain('Saving…');
  });

  it('leaves a SubmitButton at rest outside a submission', () => {
    const html = renderToStaticMarkup(
      <form>
        <SubmitButton pendingLabel="Deleting…">Delete</SubmitButton>
      </form>,
    );
    expect(html).toContain('type="submit"');
    expect(html).toContain('>Delete<');
  });
});

describe('which submit button was pressed', () => {
  const data = new FormData();
  data.set('decision', 'refuse');
  const action = () => {};

  it('is told by name and value in the data sent', () => {
    expect(pressedThis({ data, action }, { name: 'decision', value: 'refuse' })).toBe(true);
    expect(pressedThis({ data, action }, { name: 'decision', value: 'allow' })).toBe(false);
  });

  it('is told by formAction where the button has its own', () => {
    expect(pressedThis({ data, action }, { formAction: action })).toBe(true);
    expect(pressedThis({ data, action }, { formAction: () => {} })).toBe(false);
  });

  it('is the only button when it names nothing', () => {
    expect(pressedThis({ data, action }, {})).toBe(true);
  });
});
