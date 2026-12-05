import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  RiArrowDownSLine,
  RiArrowRightSLine,
  RiArrowUpSLine,
  RiCloseLine,
  RiContractUpDownLine,
  RiExpandUpDownLine,
  RiSearchLine
} from '@remixicon/react';
import {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockTitle,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockLine
} from '../ui/code-block';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  createPayloadModel,
  findPayloadMatches,
  visiblePayloadLines
} from '../../utils/payloadModel';

function HighlightedLine({ tokens, matches, active }) {
  return tokens.map((token, tokenIndex) => {
    const parts = [];
    let cursor = token.start;
    const end = cursor + token.text.length;
    for (const match of matches) {
      if (match.end <= cursor || match.start >= end) continue;
      const from = Math.max(cursor, match.start),
        to = Math.min(end, match.end);
      if (from > cursor) parts.push(token.text.slice(cursor - token.start, from - token.start));
      parts.push(
        <mark key={match.index} data-active={match.index === active || undefined}>
          {token.text.slice(from - token.start, to - token.start)}
        </mark>
      );
      cursor = to;
    }
    if (cursor < end) parts.push(token.text.slice(cursor - token.start));
    return (
      <span key={tokenIndex} className={`payload-token-${token.type}`}>
        {parts.length ? parts : token.text}
      </span>
    );
  });
}

export default function StructuredCodeBlock({ value, language, height, wrap }) {
  const id = useId(),
    searchRef = useRef(null),
    contentRef = useRef(null),
    lineRefs = useRef(new Map());
  const model = useMemo(() => createPayloadModel(value, language), [value, language]);
  const [collapsed, setCollapsed] = useState(() => new Set()),
    [findOpen, setFindOpen] = useState(false),
    [query, setQuery] = useState(''),
    [caseSensitive, setCaseSensitive] = useState(false),
    [active, setActive] = useState(0),
    [navigation, setNavigation] = useState(0),
    [page, setPage] = useState(0);
  const matches = useMemo(
    () => findPayloadMatches(model, query, caseSensitive),
    [model, query, caseSensitive]
  );
  const matchesByLine = useMemo(() => {
    const result = new Map();
    matches.forEach((match, index) => {
      if (!result.has(match.line)) result.set(match.line, []);
      result.get(match.line).push({ ...match, index });
    });
    return result;
  }, [matches]);
  const lines = useMemo(() => visiblePayloadLines(model, collapsed), [model, collapsed]);
  const pageSize = 500;
  const pageCount = Math.max(1, Math.ceil(lines.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pageLines = lines.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
  const changePage = (next) => {
    setPage(next);
    contentRef.current?.scrollTo?.({ top: 0 });
  };
  const reveal = (match) => {
    if (!match) return;
    const ancestors = new Set(
      model.ranges
        .filter((range) => match.line >= range.start && match.line <= range.end)
        .map((range) => range.id)
    );
    const next = new Set([...collapsed].filter((key) => !ancestors.has(key)));
    setCollapsed(next);
    const revealedLines = visiblePayloadLines(model, next);
    setPage(
      Math.max(
        0,
        Math.floor(revealedLines.findIndex((line) => line.index === match.line) / pageSize)
      )
    );
    setNavigation((n) => n + 1);
  };
  useEffect(() => {
    setActive(0);
    reveal(matches[0]);
  }, [matches]);
  useEffect(() => {
    if (findOpen) searchRef.current?.focus();
  }, [findOpen]);
  useEffect(() => {
    if (matches[active])
      lineRefs.current
        .get(matches[active].line)
        ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [navigation]);
  const navigate = (direction) => {
    if (!matches.length) return;
    const next = (active + direction + matches.length) % matches.length;
    setActive(next);
    reveal(matches[next]);
  };
  const closeFind = () => {
    setFindOpen(false);
    setQuery('');
    contentRef.current?.focus();
  };
  const onKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
      event.preventDefault();
      event.stopPropagation();
      setFindOpen(true);
      requestAnimationFrame(() => searchRef.current?.focus());
    } else if (event.key === 'F3') {
      event.preventDefault();
      event.stopPropagation();
      setFindOpen(true);
      navigate(event.shiftKey ? -1 : 1);
    } else if (event.key === 'Escape' && findOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeFind();
    } else if (event.key === 'Enter' && event.target === searchRef.current) {
      event.preventDefault();
      navigate(event.shiftKey ? -1 : 1);
    }
  };
  return (
    <div onKeyDown={onKeyDown} className="payload-structured">
      <CodeBlock className="payload-code" size="sm">
        <CodeBlockHeader>
          <CodeBlockTitle>
            {model.language.toUpperCase()}{' '}
            <span className="payload-document-size">
              {model.lines.length.toLocaleString()} lines · {model.byteLength.toLocaleString()}{' '}
              bytes
            </span>
          </CodeBlockTitle>
          <CodeBlockActions>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              title="Fold all"
              aria-label="Fold all"
              disabled={!model.ranges.length}
              onClick={() => {
                setCollapsed(new Set(model.ranges.map((r) => r.id)));
                setPage(0);
              }}
            >
              <RiContractUpDownLine />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              title="Unfold all"
              aria-label="Unfold all"
              disabled={!collapsed.size}
              onClick={() => {
                setCollapsed(new Set());
                setPage(0);
              }}
            >
              <RiExpandUpDownLine />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              title="Find in payload (Ctrl/Cmd+F)"
              aria-label="Find in payload"
              aria-expanded={findOpen}
              onClick={() => setFindOpen((open) => !open)}
            >
              <RiSearchLine />
            </Button>
          </CodeBlockActions>
        </CodeBlockHeader>
        {findOpen && (
          <div className="payload-find">
            <Input
              ref={searchRef}
              type="search"
              aria-label="Find in payload"
              aria-describedby={`${id}-find-hint`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find literal text…"
            />
            <span id={`${id}-find-hint`} className="sr-only">
              Literal search. Enter for next, Shift+Enter for previous, Escape to close.
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Match case"
              aria-pressed={caseSensitive}
              onClick={() => setCaseSensitive((v) => !v)}
            >
              Aa
            </Button>
            <output role="status" aria-label="Find results">
              {matches.length ? Math.min(active + 1, matches.length) : 0} of{' '}
              {matches.length.toLocaleString()}
            </output>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Previous match"
              disabled={!matches.length}
              onClick={() => navigate(-1)}
            >
              <RiArrowUpSLine />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Next match"
              disabled={!matches.length}
              onClick={() => navigate(1)}
            >
              <RiArrowDownSLine />
            </Button>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Close find"
              onClick={closeFind}
            >
              <RiCloseLine />
            </Button>
          </div>
        )}
        {(model.error || model.syntaxPaused) && (
          <p role="status" className="payload-notice">
            {model.error ||
              'Syntax coloring is paused above 256 KiB. Folding, literal search and full copy remain available.'}
          </p>
        )}
        <CodeBlockContent
          lineNumbers
          wrap={wrap}
          role="region"
          aria-label="Payload code"
          style={{ maxHeight: height || '640px' }}
          ref={contentRef}
        >
          {pageLines.map((line) => (
            <CodeBlockLine
              key={line.index}
              style={{ counterSet: `line ${line.index + 1}` }}
              data-source-line={line.index + 1}
            >
              <span className="payload-row">
                {line.range ? (
                  <button
                    type="button"
                    className="payload-fold"
                    aria-label={`${line.folded ? 'Unfold' : 'Fold'} ${line.range.kind} at line ${line.index + 1}`}
                    aria-expanded={!line.folded}
                    onClick={() =>
                      setCollapsed((previous) => {
                        const next = new Set(previous);
                        if (next.has(line.range.id)) next.delete(line.range.id);
                        else next.add(line.range.id);
                        return next;
                      })
                    }
                  >
                    {line.folded ? (
                      <RiArrowRightSLine aria-hidden="true" />
                    ) : (
                      <RiArrowDownSLine aria-hidden="true" />
                    )}
                  </button>
                ) : (
                  <span aria-hidden="true" className="payload-fold-space" />
                )}
                <span
                  className="payload-line-text"
                  ref={(element) => {
                    if (element) lineRefs.current.set(line.index, element);
                    else lineRefs.current.delete(line.index);
                  }}
                >
                  <HighlightedLine
                    tokens={model.tokens[line.index]}
                    matches={matchesByLine.get(line.index) || []}
                    active={active}
                  />
                  {line.folded && (
                    <span
                      className="payload-folded-label"
                      data-folded-label={` … ${line.hiddenLines} lines`}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </span>
            </CodeBlockLine>
          ))}
        </CodeBlockContent>
        {lines.length > pageSize && (
          <nav className="payload-pages" aria-label="Payload line pages">
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Previous lines"
              disabled={currentPage === 0}
              onClick={() => changePage(currentPage - 1)}
            >
              Previous lines
            </Button>
            <output role="status" aria-label="Visible source lines">
              Lines {(pageLines[0].index + 1).toLocaleString()} to{' '}
              {(pageLines[pageLines.length - 1].index + 1).toLocaleString()} of{' '}
              {model.lines.length.toLocaleString()}
            </output>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label="Next lines"
              disabled={currentPage === pageCount - 1}
              onClick={() => changePage(currentPage + 1)}
            >
              Next lines
            </Button>
          </nav>
        )}
      </CodeBlock>
      <p className="payload-parity-note">
        Internal comparison: multiline folding and literal find. Monaco remains the default. No
        JSONPath, regex search, schema diagnostics or virtualized rendering.
      </p>
    </div>
  );
}
