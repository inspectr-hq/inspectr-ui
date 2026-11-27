// src/components/settings/SettingsMock.jsx
import React, { useEffect, useState } from 'react';
import { Separator as Divider } from '../ui/separator';
import { List, ListItem } from '../ui/list';
import { useInspectr } from '../../context/InspectrContext';
import DialogMockConfig from './DialogMockConfig.jsx';
import BadgeIndicator from '../BadgeIndicator.jsx';

export default function SettingsMock() {
  const { client } = useInspectr();
  const [mockInfo, setMockInfo] = useState(null);
  const [mockDialogOpen, setMockDialogOpen] = useState(false);

  const fetchMockInfo = async () => {
    try {
      const data = await client.mock.getConfig();
      setMockInfo(data);
    } catch (err) {
      console.error('Mock info error', err);
      setMockInfo(null);
    }
  };

  const handleLaunchMock = async (openApiUrl) => {
    try {
      await client.mock.launch(openApiUrl);
      fetchMockInfo();
    } catch (err) {
      console.error('Mock launch error', err);
      throw err;
    }
  };

  useEffect(() => {
    fetchMockInfo();
  }, []);

  return (
    <>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
        <div>
          <h2 className="font-semibold text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
            Mock Details
          </h2>
          <p className="mt-1 text-inspectr-default leading-6 text-inspectr-content dark:text-dark-inspectr-content">
            Information about your mock configuration.
          </p>
          <div className="mt-4">
            <button
              onClick={() => setMockDialogOpen(true)}
              className="whitespace-nowrap rounded-inspectr-default bg-inspectr-brand px-4 py-2.5 text-inspectr-default font-medium text-inspectr-brand-inverted shadow-inspectr-input hover:bg-inspectr-brand-emphasis dark:bg-dark-inspectr-brand dark:text-dark-inspectr-brand-inverted dark:shadow-dark-inspectr-input dark:hover:bg-dark-inspectr-brand-emphasis"
            >
              Set OpenAPI
            </button>
          </div>
        </div>
        <div className="sm:max-w-3xl md:col-span-2">
          {!mockInfo && <p className="mt-2 text-inspectr-default">Loading mock info…</p>}
          {mockInfo && (
            <List className="mt-4 divide-y divide-inspectr-border dark:divide-dark-inspectr-border">
              <ListItem className="py-3 flex justify-between">
                <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  Status
                </span>
                <BadgeIndicator filled="true">
                  {mockInfo?.status ? 'Active' : 'Inactive'}
                </BadgeIndicator>
              </ListItem>
              <ListItem className="py-3 flex justify-between">
                <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  OpenAPI Spec
                </span>
                <a
                  href={mockInfo.openapi}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-inspectr-content dark:text-dark-inspectr-content"
                >
                  {mockInfo.openapi}
                </a>
              </ListItem>
              <ListItem className="py-3 flex justify-between">
                <span className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
                  Examples
                </span>
                <BadgeIndicator variant="neutral">{mockInfo?.examples}</BadgeIndicator>
              </ListItem>
            </List>
          )}
        </div>
      </div>
      <DialogMockConfig
        open={mockDialogOpen}
        onClose={() => setMockDialogOpen(false)}
        initialUrl={mockInfo?.openapi}
        onSubmit={handleLaunchMock}
      />
      <Divider className="my-10" />
    </>
  );
}
