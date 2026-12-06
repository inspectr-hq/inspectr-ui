// src/components/mcp/McpContentItems.jsx
import React from 'react';
import { Badge } from '../ui/badge';
import StructuredBlock from './StructuredBlock.jsx';
import ResourceOutput from './ResourceOutput.jsx';

const AnnotationBadges = ({ annotations }) => {
  if (!annotations || typeof annotations !== 'object') return null;
  const { audience, priority, lastModified } = annotations;
  const chips = [];
  if (Array.isArray(audience) && audience.length) {
    chips.push(
      <Badge key="audience" tone="slate" size="xs">
        audience: {audience.join(', ')}
      </Badge>
    );
  }
  if (priority !== undefined) {
    chips.push(
      <Badge key="priority" tone="slate" size="xs">
        priority: {priority}
      </Badge>
    );
  }
  if (lastModified) {
    chips.push(
      <Badge key="lastModified" tone="slate" size="xs">
        modified: {lastModified}
      </Badge>
    );
  }
  if (!chips.length) return null;
  return <div className="flex flex-wrap gap-2">{chips}</div>;
};

const dataUri = (mimeType, data) => {
  if (!data) return '';
  return `data:${mimeType || 'application/octet-stream'};base64,${data}`;
};

const contentItemTypeTones = {
  text: 'slate',
  image: 'violet',
  audio: 'teal',
  resource: 'emerald',
  resource_link: 'amber'
};

const ContentItemFrame = ({ item, index, annotations, meta, children }) => {
  const type = item?.type || 'unknown';

  return (
    <article aria-label={`Content item ${index + 1}`}>
      <header>
        <span>Item {index + 1}</span>
        <Badge
          variant="soft"
          tone={contentItemTypeTones[type] || 'slate'}
          className="mcp-content-type-badge rounded-full"
        >
          {type}
        </Badge>
        <div className="mcp-content-item-meta">
          {meta}
          <AnnotationBadges annotations={annotations} />
        </div>
      </header>
      {children}
    </article>
  );
};

const ContentItem = ({ item, index }) => {
  switch (item?.type) {
    case 'text':
      return (
        <ContentItemFrame item={item} index={index} annotations={item.annotations}>
          <pre>{item.text || '[empty text]'}</pre>
        </ContentItemFrame>
      );
    case 'image':
      return (
        <ContentItemFrame
          item={item}
          index={index}
          annotations={item.annotations}
          meta={
            item.mimeType ? (
              <Badge tone="slate" size="xs">
                {item.mimeType}
              </Badge>
            ) : null
          }
        >
          {item.data ? (
            <img
              src={dataUri(item.mimeType, item.data)}
              alt={item.description || 'MCP image content'}
              className="max-h-64 w-auto rounded-sm"
            />
          ) : (
            <div className="p-3 text-sm text-slate-600 dark:text-dark-inspectr-content">
              No image data provided.
            </div>
          )}
        </ContentItemFrame>
      );
    case 'audio':
      return (
        <ContentItemFrame
          item={item}
          index={index}
          annotations={item.annotations}
          meta={
            item.mimeType ? (
              <Badge tone="slate" size="xs">
                {item.mimeType}
              </Badge>
            ) : null
          }
        >
          {item.data ? (
            <audio controls className="w-full p-3">
              <source src={dataUri(item.mimeType, item.data)} type={item.mimeType || 'audio/wav'} />
              Your browser does not support the audio element.
            </audio>
          ) : (
            <div className="p-3 text-sm text-slate-600 dark:text-dark-inspectr-content">
              No audio data provided.
            </div>
          )}
        </ContentItemFrame>
      );
    case 'resource_link':
      return (
        <ContentItemFrame
          item={item}
          index={index}
          annotations={item.annotations}
          meta={
            item.mimeType ? (
              <Badge tone="slate" size="xs">
                {item.mimeType}
              </Badge>
            ) : null
          }
        >
          <div className="space-y-1 p-3 text-sm text-slate-800 dark:text-dark-inspectr-content">
            <div className="font-semibold">{item.name || item.title || 'Unnamed resource'}</div>
            <div className="break-all text-xs text-slate-600 dark:text-dark-inspectr-content">
              {item.uri || 'No URI'}
            </div>
            {item.description ? (
              <div className="text-sm text-slate-700 dark:text-dark-inspectr-content">
                {item.description}
              </div>
            ) : null}
          </div>
        </ContentItemFrame>
      );
    case 'resource': {
      const resource = item.resource || item;
      return (
        <ContentItemFrame
          item={item}
          index={index}
          annotations={resource.annotations || item.annotations}
          meta={
            resource.mimeType ? (
              <Badge tone="slate" size="xs">
                {resource.mimeType}
              </Badge>
            ) : null
          }
        >
          <div className="p-3">
            <ResourceOutput resource={resource} mimeType={resource.mimeType} />
          </div>
        </ContentItemFrame>
      );
    }
    default:
      return (
        <ContentItemFrame item={item} index={index}>
          <StructuredBlock data={item} copyText={JSON.stringify(item, null, 2)} />
        </ContentItemFrame>
      );
  }
};

const McpContentItems = ({ items = [] }) => {
  if (!Array.isArray(items) || !items.length) {
    return (
      <div className="text-sm text-slate-500 dark:text-dark-inspectr-content">
        No content items returned.
      </div>
    );
  }

  return items.map((item, idx) => <ContentItem key={idx} item={item} index={idx} />);
};

export default McpContentItems;
