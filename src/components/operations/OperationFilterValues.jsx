import React, { useEffect, useId, useRef, useState } from 'react';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { Button } from '../ui/button.jsx';
import { Input } from '../ui/input.jsx';
import { Badge } from '../ui/badge.jsx';
import {
  useInspectrColorScheme,
  useInspectrThemeStyle,
  buildFoundationThemeStyle
} from '../ui/theme.jsx';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { getStatusVariant } from '../../utils/getStatusClass.js';

// Multi-value filter picker, with the selected values above its searchable menu.
export default function OperationFilterValues({ name, label, options, selected = [], onChange }) {
  const id = useId();
  const theme = useInspectrColorScheme();
  const { themeConfig } = useInspectr();
  const ownerStyle = useInspectrThemeStyle();
  const portalStyle = ownerStyle ?? buildFoundationThemeStyle(themeConfig);
  const input = useRef(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const choices = [...new Set([...options, ...selected])].filter(
    (value) => !selected.includes(value) && value.toLowerCase().includes(query.toLowerCase())
  );
  useEffect(() => {
    document.getElementById(`${id}-option-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, id, query]);
  const add = (value) => {
    onChange([...selected, value]);
    setQuery('');
    setActive(0);
    input.current?.focus();
  };
  const badgeVariant = (value) => {
    if (name === 'status') return getStatusVariant(value);
    if (name === 'mcpTool' || /^(tools?|tools?\/)/.test(value)) return 'mcp-tool';
    if (name === 'mcpResource' || /^(resources?|resources?\/)/.test(value)) return 'mcp-resource';
    if (name === 'mcpPrompt' || /^(prompts?|prompts?\/)/.test(value)) return 'mcp-prompt';
    return 'secondary';
  };
  const placeholder =
    name === 'status'
      ? 'status code'
      : name === 'method'
        ? 'method'
        : name.startsWith('mcp')
          ? label
          : label.toLowerCase();
  return (
    <div className="operation-filter-field">
      <label htmlFor={id}>{label}</label>
      {selected.length > 0 && (
        <div className="filter-selected-values">
          {selected.map((value) => (
            <Badge key={value} variant={badgeVariant(value)}>
              {value}
              <button
                type="button"
                aria-label={`Remove ${label} ${value}`}
                onClick={() => onChange(selected.filter((entry) => entry !== value))}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path d="m6 6 12 12M6 18 18 6" />
                </svg>
              </button>
            </Badge>
          ))}
        </div>
      )}
      <Popover className="relative">
        {({ open }) => (
          <>
            <PopoverButton
              as={Button}
              id={id}
              variant="outline"
              role="combobox"
              aria-label={`Add ${label}`}
              aria-expanded={open}
              aria-controls={`${id}-options`}
              className="filter-value-trigger"
              onClick={() => {
                setQuery('');
                setActive(0);
              }}
            >
              <span>Add {placeholder}...</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </PopoverButton>
            <PopoverPanel
              anchor="bottom start"
              className="inspectr-theme filter-values-popover"
              data-theme={theme}
              style={portalStyle}
              focus
            >
              <Input
                ref={input}
                autoFocus
                placeholder={`Search ${label.toLowerCase()}...`}
                aria-label={`${label} search`}
                role="combobox"
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls={`${id}-options`}
                aria-activedescendant={choices[active] ? `${id}-option-${active}` : undefined}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActive((index) =>
                      Math.max(
                        0,
                        Math.min(choices.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1))
                      )
                    );
                  }
                  if (event.key === 'Enter' && choices[active]) {
                    event.preventDefault();
                    add(choices[active]);
                  }
                  if (event.key === 'Backspace' && !query && selected.length) {
                    onChange(selected.slice(0, -1));
                  }
                }}
              />
              <div
                role="listbox"
                id={`${id}-options`}
                aria-label={`${label} options`}
                className="filter-value-options"
              >
                {choices.map((value, index) => (
                  <button
                    type="button"
                    role="option"
                    id={`${id}-option-${index}`}
                    aria-selected={active === index}
                    key={value}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => add(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
              {!choices.length && (
                <p className="filter-no-options" role="status">
                  No additional matches
                </p>
              )}
            </PopoverPanel>
          </>
        )}
      </Popover>
    </div>
  );
}
