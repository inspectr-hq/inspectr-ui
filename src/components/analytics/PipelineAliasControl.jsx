import React, { useState } from 'react';
import { RiPencilLine } from '@remixicon/react';
import { Button } from '../ui/button.jsx';
import PipelineAliasInput from './PipelineAliasInput.jsx';

export default function PipelineAliasControl({ name, source, inputs, onRename, children }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className={children ? 'min-w-0 flex-1' : 'w-28 min-w-0'}>
        <PipelineAliasInput
          name={name}
          inputs={inputs}
          ariaLabel={`SQL alias for ${source}`}
          compact
          onRename={onRename}
          onFinish={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className={'flex min-w-0 items-center gap-1 ' + (children ? 'flex-1' : '')}>
      {children ||
        (name !== source && (
          <span className="min-w-0 truncate font-mono text-xs" title={`SQL alias: ${name}`}>
            AS {name}
          </span>
        ))}
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 text-muted-foreground"
        aria-label={`Edit SQL alias for ${source}`}
        title="Edit SQL alias"
        onClick={() => setEditing(true)}
      >
        <RiPencilLine aria-hidden="true" />
      </Button>
    </div>
  );
}
