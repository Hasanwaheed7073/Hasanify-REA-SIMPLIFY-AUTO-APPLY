/**
 * What an AI writes, with its marks (**bold**, "- " for a point …): as HTML for the side panel, and as the plain text
 * for a form or the clipboard. Both come from the same reading: what goes into the form is what the panel shows.
 *
 *   html(text)   safe: everything that isn't a mark is escaped, and nothing in it can be clicked
 *   plain(text)
 */
(() => {
  'use strict';

  // ── Inside a line ─────────────────────────────────────────────────────────

  const WORD = '[\\p{L}\\p{N}_]';
  const MARKS = new RegExp([
    '\\\\(?<letter>[\\\\`*_~#>$|()[\\]{}.!+-])', '`(?<code>[^`\\n]+)`', '!?\\[(?<words>[^[\\]\\n]+)\\]\\((?<address>https?:\\/\\/[^\\s()"<>]+)(?: "[^"\\n]*")?\\)',
    '\\*\\*(?=[^\\s*]|\\*[^\\s*])(?<bold>(?:[^*\\n]|\\*(?!\\*))+?\\*?)(?<=\\S)\\*\\*', `(?<!${WORD})__(?=\\S)(?<bold2>[^_\\n]+)(?<=\\S)__(?!${WORD})`,
    `(?<![\\p{L}\\p{N}*])\\*(?=[^\\s*])(?<slanted>[^*\\n]+)(?<=\\S)\\*(?![\\p{L}\\p{N}*])`, `(?<![/${WORD.slice(1)})_(?=\\S)(?<slanted2>[^_\\n]+)(?<=\\S)_(?!${WORD})`, '~~(?=\\S)(?<struck>[^~\\n]+)(?<=\\S)~~',
  ].join('|'), 'gu');
  /** `words`: how text is written · `mark`: how a marked piece is */
  function inline(text, { words, mark }) {
    let out = '', at = 0;
    const inner = (t) => inline(t, { words, mark });
    for (const { 0: all, index, groups: g } of text.matchAll(MARKS)) {
      out += words(text.slice(at, index));
      at = index + all.length;
      const bold = g.bold ?? g.bold2, slanted = g.slanted ?? g.slanted2;
      if (g.letter) out += words(g.letter);
      else if (g.code) out += mark('code', words(g.code));
      else if (g.words) out += g.words.replace(/^https?:\/\//, '') === g.address.replace(/^https?:\/\//, '') ? words(g.address) : `${inner(g.words)}${words(` (${g.address})`)}`; // said, not hidden: the page may have asked for it
      else out += bold ? mark('b', inner(bold)) : slanted ? mark('i', inner(slanted)) : mark('s', inner(g.struck));
    }
    return out + words(text.slice(at));
  }

  // ── Line by line ──────────────────────────────────────────────────────────

  const ITEM = /^(\s*)(?:[-*+•]|(\d{1,3})[.)])\s+(\S.*)$/, FENCE = /^\s*(?:```|~~~)/, BETWEEN = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/;
  const cells = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim());

  /**
   * [{ tag: 'p' | 'h4' | 'pre' | 'blockquote', lines } · { tag: 'table', rows } · { tag: 'hr' } · { tag: 'li', depth, number, lines }]
   * `number` is null for a dot. A list may be interrupted, and goes on with the number it says.
   */
  function blocks(text) {
    const out = [], lines = text.split('\n');
    let open = null, indents = [], numbers = []; // the block the next line may belong to · the lists we are in
    const add = (block) => { if (block.tag !== 'li') { indents = []; numbers = []; } out.push(block); return block; };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i], item = ITEM.exec(line), heading = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/.exec(line), quote = /^\s{0,3}>\s?(.*)$/.exec(line);
      if (FENCE.test(line)) {
        const end = lines.findIndex((l, k) => k > i && FENCE.test(l)), last = end < 0 ? lines.length : end;
        add({ tag: 'pre', lines: lines.slice(i + 1, last) });
        i = last;
        open = null;
      } else if (!line.trim()) open = open?.tag === 'li' ? { ...open, gap: true } : null;
      else if (/^\s{0,3}(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/.test(line)) { add({ tag: 'hr' }); open = null; }
      else if (item) {
        const [, space, digits, words] = item, indent = space.replace(/\t/g, '    ').length;
        while (indents.length && indent < indents.at(-1)) indents.pop();
        if (!indents.length || indent > indents.at(-1) + 1) indents.push(indent);
        const depth = indents.length - 1, before = numbers[depth] ?? 0, number = digits ? (before && digits <= before ? before + 1 : Number(digits)) : null;
        numbers.length = depth + 1;
        if (number != null) numbers[depth] = number;
        open = add({ tag: 'li', depth, number, lines: [words] });
      } else if (heading) { add({ tag: 'h4', lines: [heading[1]] }); open = null; }
      else if (line.includes('|') && BETWEEN.test(lines[i + 1] ?? '') && lines[i + 1].includes('-')) {
        const rows = [cells(line)];
        for (i += 2; i < lines.length && lines[i].includes('|'); i++) rows.push(cells(lines[i]));
        i--;
        add({ tag: 'table', rows });
        open = null;
      } else if (quote) open?.tag === 'blockquote' ? open.lines.push(quote[1]) : open = add({ tag: 'blockquote', lines: [quote[1]] });
      else if (open?.tag === 'p' || (open?.tag === 'li' && (!open.gap || /^\s{2,}/.test(line)))) open.lines.push(open.tag === 'li' ? line.trim() : line);
      else open = add({ tag: 'p', lines: [line] });
    }
    return out;
  }

  /** Without the block or the quotation marks that some put around the whole of it. A text that only starts and ends with a quotation keeps them. */
  function bare(text) {
    const said = String(text ?? '').replace(/\r\n?/g, '\n').trim(), block = /^```[\w-]*\n([\s\S]*?)\n?```$/.exec(said)?.[1], t = (block != null && !block.includes('```') ? block : said).replace(/<br\s*\/?>/gi, '\n').trim();
    return /^"([^"]+)"$/.exec(t)?.[1] ?? /^[“„]([^“”„]+)[”“]$/.exec(t)?.[1] ?? t;
  }

  // ── The two ways to write it ──────────────────────────────────────────────

  const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const MARKED = { words: esc, mark: (tag, inner) => `<${tag}>${inner}</${tag}>` }, UNMARKED = { words: (t) => t, mark: (_, inner) => inner };

  function html(text) {
    let out = '';
    const lists = [], said = (lines) => lines.map((l) => inline(l, MARKED)).join('<br>'), close = (depth) => { while (lists.length > depth) out += `</li></${lists.pop()}>`; };
    for (const { tag, lines, rows, depth, number } of blocks(bare(text))) {
      if (tag !== 'li') close(0);
      if (tag === 'li') {
        const list = number == null ? 'ul' : 'ol';
        close(depth + 1);
        if (lists[depth] && lists[depth] !== list) close(depth);
        if (lists[depth]) out += '</li>'; else { out += `<${list}>`; lists.push(list); }
        out += `<li${number == null ? '' : ` value="${number}"`}>${said(lines)}`;
      } else if (tag === 'table') out += `<table>${rows.map((r, i) => `<tr>${r.map((c) => `<t${i ? 'd' : 'h'}>${inline(c, MARKED)}</t${i ? 'd' : 'h'}>`).join('')}</tr>`).join('')}</table>`;
      else out += tag === 'hr' ? '<hr>' : `<${tag}>${tag === 'pre' ? esc(lines.join('\n')) : said(lines)}</${tag}>`;
    }
    close(0);
    return out;
  }

  function plain(text) {
    let out = '', was = '';
    const said = (lines) => lines.map((l) => inline(l, UNMARKED));
    for (const { tag, lines, rows, depth, number } of blocks(bare(text))) {
      if (tag === 'hr') continue;
      const space = '  '.repeat(depth ?? 0);
      out += `${!out ? '' : tag === 'li' && was === 'li' ? '\n' : '\n\n'}${tag === 'li' ? `${space}${number == null ? '•' : `${number}.`} ${said(lines).join(`\n${space}  `)}` : tag === 'table' ? rows.map((r) => said(r).join(' | ')).join('\n') : tag === 'pre' ? lines.join('\n') : said(lines).join('\n')}`;
      was = tag;
    }
    return out.trim();
  }

  globalThis.HasanifyMarkdown = Object.freeze({ html, plain });
})();
