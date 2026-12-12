// src/components/TagFilterDropdown.jsx
import React, { useEffect, useRef, useState } from 'react';
import { RiPriceTag3Line, RiCheckLine } from '@remixicon/react';
import TagPill from './TagPill.jsx';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export default function TagFilterDropdown({
  tags = [],
  selectedTag,
  onSelect,
  disabled = false,
  loading = false,
  error,
  fullWidth = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const hasSelection = Boolean(selectedTag);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event) => {
      if (!menuRef.current || !buttonRef.current) return;
      if (menuRef.current.contains(event.target) || buttonRef.current.contains(event.target)) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const toggleOpen = () => {
    if (disabled) return;
    setIsOpen((prev) => !prev);
  };

  const closeMenu = () => setIsOpen(false);

  const handleSelect = (tag) => {
    if (disabled) return;
    onSelect?.(tag);
    closeMenu();
  };

  const buttonLabelId = 'tag-filter-dropdown-label';

  return (
    <div className={cx('relative inline-block text-left', fullWidth ? 'w-full' : '')}>
      <button
        type="button"
        ref={buttonRef}
        onClick={toggleOpen}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !isOpen) {
            event.preventDefault();
            setIsOpen(true);
          }
        }}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-labelledby={buttonLabelId}
        className={cx(
          'inline-flex items-center gap-2 rounded-inspectr-small border border-inspectr-border bg-inspectr-background px-3 py-2 text-sm font-medium text-inspectr-content-strong shadow-inspectr-input transition focus:z-10 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inspectr-brand/60 min-h-[42px]',
          fullWidth ? 'w-full justify-start' : '',
          'hover:bg-inspectr-background-subtle disabled:cursor-not-allowed disabled:opacity-70',
          'dark:border-dark-inspectr-border dark:bg-gray-950 dark:text-dark-inspectr-content-strong dark:shadow-dark-inspectr-input dark:hover:bg-gray-950/60'
        )}
      >
        <span id={buttonLabelId} className="sr-only">
          Filter statistics by tag
        </span>
        <RiPriceTag3Line className="h-4 w-4" aria-hidden />
        {hasSelection ? (
          <TagPill tag={selectedTag} />
        ) : (
          <span className="text-xs uppercase tracking-wide">All tags</span>
        )}
      </button>

      {isOpen ? (
        <div
          ref={menuRef}
          role="menu"
          aria-orientation="vertical"
          aria-labelledby={buttonLabelId}
          className={cx(
            'absolute z-50 mt-2 w-64 rounded-md border border-inspectr-border bg-inspectr-background p-2 shadow-xl shadow-black/[2.5%] focus:outline-hidden dark:border-dark-inspectr-border dark:bg-gray-950',
            fullWidth ? 'left-0 right-auto origin-top-left' : 'right-0 origin-top-right'
          )}
        >
          <div className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-inspectr-content dark:text-dark-inspectr-content">
            Select a tag
          </div>
          <div className="max-h-60 overflow-y-auto">
            <button
              type="button"
              role="menuitemradio"
              aria-checked={!hasSelection}
              onClick={() => handleSelect(null)}
              className={cx(
                'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition',
                'text-gray-500 hover:bg-inspectr-background-subtle focus:outline-hidden focus-visible:bg-inspectr-background-subtle dark:text-gray-400 dark:hover:bg-dark-inspectr-background dark:focus-visible:bg-dark-inspectr-background',
                !hasSelection
                  ? 'font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong'
                  : ''
              )}
            >
              <span className="text-xs font-medium uppercase tracking-wide">All tags</span>
              {!hasSelection ? (
                <RiCheckLine
                  className="ml-auto h-4 w-4 text-inspectr-brand dark:text-dark-inspectr-brand"
                  aria-hidden
                />
              ) : null}
            </button>
            <div className="my-2 h-px bg-inspectr-border dark:bg-dark-inspectr-border" />
            {loading ? (
              <div className="px-2 py-4 text-center text-xs text-gray-500 dark:text-gray-400">
                Loading tags…
              </div>
            ) : tags.length === 0 ? (
              <div className="px-2 py-4 text-center text-xs text-gray-500 dark:text-gray-400">
                {error ? error : 'No tags available'}
              </div>
            ) : (
              tags.map((tag) => {
                const isSelected = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => handleSelect(tag)}
                    className={cx(
                      'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition',
                      'text-inspectr-content-strong hover:bg-inspectr-background-subtle focus:outline-hidden focus-visible:bg-inspectr-background-subtle dark:text-dark-inspectr-content-strong dark:hover:bg-dark-inspectr-background dark:focus-visible:bg-dark-inspectr-background',
                      isSelected ? 'font-semibold' : ''
                    )}
                  >
                    <TagPill tag={tag} />
                    {isSelected ? (
                      <RiCheckLine
                        className="ml-auto h-4 w-4 text-inspectr-brand dark:text-dark-inspectr-brand"
                        aria-hidden
                      />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
