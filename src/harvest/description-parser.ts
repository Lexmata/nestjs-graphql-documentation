import type { ParsedTags } from './docs-model.js';

export interface ParsedDescription {
  body: string;
  tags: ParsedTags;
}

type TagName = 'example' | 'auth' | 'since';
const KNOWN_TAGS: TagName[] = ['example', 'auth', 'since'];

export function parseDescription(input: string | undefined | null): ParsedDescription {
  const tags: ParsedTags = { examples: [] };
  if (!input) return { body: '', tags };

  const lines = input.split(/\r?\n/);
  const bodyLines: string[] = [];
  let isInFence = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('```')) {
      isInFence = !isInFence;
      bodyLines.push(line);
      i++;
      continue;
    }

    if (!isInFence) {
      const tag = matchTag(line);
      if (tag) {
        if (tag.name === 'example') {
          const continuation = exampleContinuation(lines, i + 1);
          tags.examples.push((tag.value ? [tag.value, ...continuation] : continuation).join('\n'));
          i += 1 + continuation.length;
          continue;
        }
        if (tag.name === 'auth') {
          tags.auth = tag.value.trim();
          i++;
          continue;
        }
        if (tag.name === 'since') {
          tags.since = tag.value.trim();
          i++;
          continue;
        }
      }
    }

    bodyLines.push(line);
    i++;
  }

  // Strip leading and trailing blank lines from body
  while (bodyLines.length > 0 && bodyLines[0].trim() === '') bodyLines.shift();
  while (bodyLines.length > 0 && bodyLines.at(-1)!.trim() === '') bodyLines.pop();

  return { body: bodyLines.join('\n'), tags };
}

// The lines after an `@example` tag that still belong to it: everything up to
// the next blank line or the next known tag.
function exampleContinuation(lines: string[], start: number): string[] {
  let end = start;
  while (end < lines.length && lines[end].trim() !== '' && !matchTag(lines[end])) end++;
  return lines.slice(start, end);
}

function matchTag(line: string): { name: TagName; value: string } | null {
  const m = /^@([a-zA-Z]+)(?:\s+(.*))?$/.exec(line);
  if (!m) return null;
  const name = m[1] as TagName;
  return KNOWN_TAGS.includes(name) ? { name, value: m[2] ?? '' } : null;
}
