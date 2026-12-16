import { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction
} from '@/components/ui/alert-dialog';
import { WorkspaceHeader } from '@/components/WorkspaceHeader';
import { OperationsPane } from '@/components/OperationsPane';
import { OperationInspector } from '@/components/OperationInspector';
import { TraceWorkspace } from '@/components/TraceWorkspace';
import { EmptyState } from '@/components/patterns';
import { useWorkbench } from '@/useWorkbench';
const DEFAULT_OPERATIONS_WIDTH = '33%';
function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 900px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 900px)');
    const update = () => setNarrow(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return narrow;
}
export function App() {
  const model = useWorkbench();
  const [confirmation, setConfirmation] = useState(null);
  const panel = useRef(null);
  const narrow = useNarrow();
  useEffect(() => {
    model.setMobileDetail(false);
  }, [narrow]);
  const inspector = model.selected ? (
    <OperationInspector key={model.selected.id} model={model} confirm={setConfirmation} />
  ) : (
    <EmptyState title="Select an operation" description="Captured requests will appear here." />
  );
  return (
    <TooltipProvider delayDuration={350}>
      <div className="inspectr-prototype" data-theme={model.theme}>
        <WorkspaceHeader model={model} />
        {model.tracing ? (
          <TraceWorkspace
            key={model.selected.id}
            origin={model.selected}
            onBack={() => model.setTracing(false)}
          />
        ) : narrow ? (
          <main className="narrow-workbench">
            {model.mobileDetail ? (
              inspector
            ) : (
              <OperationsPane model={model} confirm={setConfirmation} />
            )}
          </main>
        ) : (
          <main className="workbench">
            <ResizablePanelGroup orientation="horizontal">
              <ResizablePanel
                id="operations"
                panelRef={panel}
                defaultSize={DEFAULT_OPERATIONS_WIDTH}
                minSize={320}
                maxSize="55%"
              >
                <OperationsPane model={model} confirm={setConfirmation} />
              </ResizablePanel>
              <ResizableHandle
                aria-label="Resize operations panel"
                onDoubleClick={() => panel.current?.resize(DEFAULT_OPERATIONS_WIDTH)}
              >
                <span className="resize-grip" aria-hidden="true">
                  <GripVertical />
                </span>
              </ResizableHandle>
              <ResizablePanel id="details" minSize={480}>
                {inspector}
              </ResizablePanel>
            </ResizablePanelGroup>
          </main>
        )}
        <AlertDialog open={!!confirmation} onOpenChange={(open) => !open && setConfirmation(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{confirmation?.title}</AlertDialogTitle>
              <AlertDialogDescription>{confirmation?.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                aria-label="Confirm deletion"
                onClick={() => {
                  if (confirmation?.onConfirm) confirmation.onConfirm();
                  else model.remove(confirmation.ids);
                  setConfirmation(null);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Toaster theme={model.theme} position="bottom-right" richColors closeButton />
      </div>
    </TooltipProvider>
  );
}
