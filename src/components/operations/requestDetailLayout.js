// Badges and action labels respond to the detail panel width, not the viewport.
export const requestDetailLabelVisibility = (hasTrace) =>
  hasTrace
    ? 'hidden [@container(min-width:900px)]:inline'
    : 'hidden [@container(min-width:520px)]:inline';
