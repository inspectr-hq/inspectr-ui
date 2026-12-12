// src/components/ListPagination.jsx
import React from 'react';

const ListPagination = ({
  currentPage: currentPageProp,
  totalPages: totalPagesProp,
  meta,
  onPageChange,
  alwaysShow = true,
  footerControls,
  compact = false,
  ariaLabel = 'Request history pagination'
}) => {
  const safeNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const metaPage = safeNumber(meta?.page ?? meta?.current_page);
  const metaTotalPages = safeNumber(meta?.total_pages ?? meta?.totalPages);

  const availablePages = metaTotalPages ?? safeNumber(totalPagesProp) ?? 0;
  const totalPages = Math.max(1, availablePages);
  const computedCurrentPage = metaPage ?? safeNumber(currentPageProp) ?? 1;
  const currentPage = totalPages > 0 ? Math.min(Math.max(1, computedCurrentPage), totalPages) : 1;

  if ((availablePages <= 0 && !footerControls) || (!alwaysShow && totalPages <= 1)) {
    return null;
  }

  const isInteractive = typeof onPageChange === 'function';

  const handlePageChange = (page) => {
    if (!isInteractive) return;
    if (page < 1 || page > totalPages) return;
    if (page === currentPage) return;
    onPageChange(page);
  };

  // Helper function to compute page numbers with ellipsis when totalPages > 7.
  const getPageNumbers = (currentPage, totalPages) => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        // Show pages 1 to 5, ellipsis, last page.
        for (let i = 1; i <= 5; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        // Show first page, ellipsis, then last 5 pages.
        pages.push(1);
        pages.push('ellipsis');
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // Show first page, ellipsis, currentPage-1, currentPage, currentPage+1, ellipsis, last page.
        pages.push(1);
        pages.push('ellipsis');
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push('ellipsis');
        pages.push(totalPages);
      }
    }
    return pages;
  };

  const pageNumbers = getPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label={ariaLabel}
      className={`relative flex items-center justify-between gap-2 border-t border-border ${compact ? 'h-[52px] shrink-0 px-4' : 'min-h-10 px-2'}`}
    >
      <ul
        className={`flex min-w-0 items-center justify-start text-xs ${compact ? 'h-6 gap-0.5' : 'h-8'}`}
      >
        {/* Previous Button */}
        <li>
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={!isInteractive || currentPage <= 1}
            className={`flex items-center justify-center leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${compact ? 'size-6 rounded text-muted-foreground hover:bg-muted hover:text-foreground' : 'h-7 rounded-s-lg border border-e-0 border-gray-300 bg-white px-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'}`}
          >
            <span className="sr-only">Previous</span>
            <svg
              className="w-2.5 h-2.5 rtl:rotate-180"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 6 10"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 1 1 5l4 4"
              />
            </svg>
          </button>
        </li>

        {/* Page Numbers */}
        {pageNumbers.map((item, index) => {
          if (item === 'ellipsis') {
            return (
              <li key={`ellipsis-${index}`}>
                <span
                  className={`flex items-center justify-center leading-tight text-muted-foreground ${compact ? 'size-6' : 'h-7 border border-gray-300 bg-white px-2'}`}
                >
                  ...
                </span>
              </li>
            );
          }
          const active = item === currentPage;
          return (
            <li key={item}>
              <button
                onClick={() => handlePageChange(item)}
                disabled={!isInteractive}
                className={`flex items-center justify-center leading-tight transition-colors disabled:cursor-not-allowed ${compact ? `size-6 rounded ${active ? 'bg-primary/10 font-medium text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}` : active ? 'z-10 h-7 border border-blue-300 bg-blue-50 px-2 text-blue-600 hover:bg-blue-100 hover:text-blue-700 dark:border-gray-700 dark:bg-gray-700 dark:text-white' : 'h-7 border border-gray-300 bg-white px-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'}`}
              >
                {item}
              </button>
            </li>
          );
        })}

        {/* Next Button */}
        <li>
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={!isInteractive || currentPage >= totalPages}
            className={`flex items-center justify-center leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${compact ? 'size-6 rounded text-muted-foreground hover:bg-muted hover:text-foreground' : 'h-7 rounded-e-lg border border-gray-300 bg-white px-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white'}`}
          >
            <span className="sr-only">Next</span>
            <svg
              className="w-2.5 h-2.5 rtl:rotate-180"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 6 10"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="m1 9 4-4-4-4"
              />
            </svg>
          </button>
        </li>
      </ul>
      {footerControls}
    </nav>
  );
};

export default ListPagination;
