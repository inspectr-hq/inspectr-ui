import React, { useId } from 'react';
import { InspectionCopyButton } from '../ui/inspection-details';
import '../../styles/settings.css';

export function SettingsSection({ title, description, actions, children }) {
  const id = useId();
  return (
    <section className="settings-section" aria-labelledby={id}>
      <header>
        <div>
          <h2 id={id}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="settings-actions">{actions}</div>}
      </header>
      <div className="settings-section-content">{children}</div>
    </section>
  );
}
export function SettingsRows({ children }) {
  return <dl className="settings-rows">{children}</dl>;
}
export function SettingRow({ label, description, children }) {
  return (
    <div className="settings-row">
      <dt>
        <span>{label}</span>
        {description && <p>{description}</p>}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}
export function SettingsUrl({ value, label, children }) {
  return (
    <div className="settings-url">
      {children}
      <code>{value || 'Not set'}</code>
      {value && <InspectionCopyButton value={value} label={`Copy ${label}`} />}
    </div>
  );
}
