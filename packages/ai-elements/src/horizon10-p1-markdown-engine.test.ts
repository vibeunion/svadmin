import { describe, expect, it } from 'vitest';
import {
  createGraphemeTypewriterController,
  createIncrementalHeadingMarkdownCache,
  escapeUntrustedMarkdownHtml,
  extractIncompleteMarkdownSkeletons,
  segmentGraphemeSafeUnits,
  splitMarkdownAtSafeAtxHeadings,
} from './markdown-stream.js';

describe('Horizon-10 P1: Incremental ATX Heading Markdown Cache & Grapheme Typewriter (h10-7)', () => {
  it('splits strictly on column-0 ATX headings outside code fences and reuses frozen prefix caches O(1)', () => {
    const doc = [
      '# Overview',
      'Intro paragraph with `<script>keep_in_code</script>` and <script>alert(1)</script>.',
      '```bash',
      '# shell comment inside fence must NOT split heading',
      'echo "ok"',
      '```',
      '## Architecture',
      'Second section growing...',
    ].join('\n');

    const split = splitMarkdownAtSafeAtxHeadings(doc);
    expect(split.length).toBe(2);
    expect(split[0]?.headingLevel).toBe(1);
    expect(split[0]?.text).toContain('# shell comment inside fence');
    expect(split[1]?.headingLevel).toBe(2);

    const escaped = escapeUntrustedMarkdownHtml(split[0]?.text ?? '');
    expect(escaped).toContain('`<script>keep_in_code</script>`');
    expect(escaped).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    let transformCalls = 0;
    const cache = createIncrementalHeadingMarkdownCache({
      keepSectionsOnEnd: true,
      escapeRawHtml: true,
      transformSection: (s) => {
        transformCalls += 1;
        return s;
      },
    });

    const snap1 = cache.setContent(doc, true);
    expect(snap1.sections.length).toBe(2);
    expect(snap1.sections[0]?.frozen).toBe(true);
    expect(snap1.sections[1]?.frozen).toBe(false);
    expect(transformCalls).toBe(2);

    // Appending tokens to tail section reuses frozen section 0 from cache without re-transforming
    const snap2 = cache.push(' more streaming tokens [Docs](/guide/start');
    expect(snap2.cachedSectionHits).toBe(1);
    expect(snap2.reparsedSectionCount).toBe(1);
    expect(snap2.tailSkeletons).toEqual([
      { kind: 'link', rawFragment: '[Docs](/guide/start', label: 'Docs' },
    ]);

    const done = cache.finish();
    expect(done.sections.length).toBe(2);
    expect(done.sections.every((s) => s.frozen)).toBe(true);
  });

  it('detects incomplete table/image/xml skeletons and steps grapheme-safe ZWJ emoji clusters without tearing', () => {
    const tableTail = extractIncompleteMarkdownSkeletons('Intro\n| Metric | Value |', true);
    expect(tableTail.skeletons[0]?.kind).toBe('table');
    expect(tableTail.sanitizedTail).toBe('Intro');

    const xmlTail = extractIncompleteMarkdownSkeletons(' Text <MetricCard title="Q4', true);
    expect(xmlTail.skeletons[0]?.kind).toBe('xml');
    expect(xmlTail.skeletons[0]?.label).toBe('MetricCard');

    const emojiText = '状态👨‍👩‍👧‍👦正常🇸🇬完成';
    const units = segmentGraphemeSafeUnits(emojiText, { unit: 'char' });
    expect(units).toContain('👨‍👩‍👧‍👦');
    expect(units).toContain('🇸🇬');

    const tw = createGraphemeTypewriterController({ unit: 'char', minCps: 20, maxCps: 200 });
    tw.setTarget(emojiText);
    const step1 = tw.step(50);
    expect(step1.visibleText.includes('\uFFFD')).toBe(false);
    expect(tw.flushAll()).toBe(emojiText);
  });
});
