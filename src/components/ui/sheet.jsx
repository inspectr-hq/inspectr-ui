import React from 'react';
import {
  Dialog,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogDescription
} from './dialog.jsx';

const Sheet = Dialog;
const SheetTrigger = DialogTrigger;
const SheetClose = DialogClose;
const SheetTitle = DialogTitle;
const SheetDescription = DialogDescription;
const SheetContent = React.forwardRef(function SheetContent(props, ref) {
  return <DialogContent ref={ref} {...props} variant="sheet" />;
});

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetTitle, SheetDescription };
