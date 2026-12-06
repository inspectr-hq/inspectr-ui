import React from 'react';

const DividerText = ({ text, align = 'center' }) => {
  if (align === 'left') {
    return (
      <div className="flex items-center my-1">
        <span className="px-3 text-xs text-muted-foreground">{text}</span>
        <div className="grow border-t border-border" />
      </div>
    );
  } else if (align === 'right') {
    return (
      <div className="flex items-center my-1">
        <div className="grow border-t border-border" />
        <span className="px-3 text-xs text-muted-foreground">{text}</span>
      </div>
    );
  }

  // default: center alignment
  return (
    <div className="flex items-center my-1">
      <div className="grow border-t border-border" />
      <span className="px-3 text-xs text-muted-foreground">{text}</span>
      <div className="grow border-t border-border" />
    </div>
  );
};

export default DividerText;
