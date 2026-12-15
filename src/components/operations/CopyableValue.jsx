import React, { useState } from 'react';

const CopyableValue = ({ value, label, className = 'w-full' }) => {
  const [copied, setCopied] = useState(false);
  const timeoutRef = React.useRef(null);
  const text = String(value ?? '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error(`Failed to copy ${label}:`, error);
    }
  };

  React.useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied' : `Copy ${label}`}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      className={`group relative block min-w-0 cursor-pointer break-all rounded-sm pr-5 text-right font-mono text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${className}`}
    >
      <span>{text}</span>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {copied ? `${label} copied to clipboard` : ''}
      </span>
      <span
        aria-hidden="true"
        className={`absolute right-0 top-1/2 -translate-y-1/2 transition-opacity ${
          copied
            ? 'text-emerald-600 opacity-100 dark:text-emerald-400'
            : 'text-muted-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
        }`}
      >
        {copied ? (
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m5 12 4 4L19 6" />
          </svg>
        ) : (
          <svg
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
          </svg>
        )}
      </span>
    </button>
  );
};

export default CopyableValue;
