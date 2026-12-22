import { useRef, useState } from 'react';

const HISTORY_LIMIT = 100;
const TYPING_INTERVAL = 750;

export function useDashboardHistory(definition, onChange) {
  const history = useRef({ past: [], future: [], present: definition, prop: definition });
  const typing = useRef(null);
  const [, render] = useState(0);
  const state = history.current;

  if (state.prop !== definition) {
    state.prop = definition;
    if (state.present !== definition) {
      state.past = [];
      state.future = [];
      state.present = definition;
      typing.current = null;
    }
  }

  const publish = (next) => {
    state.present = next;
    onChange(next);
    render((value) => value + 1);
  };
  const change = (next) => {
    if (next === state.present) return;
    const element = document.activeElement;
    const textInput =
      element?.tagName === 'TEXTAREA' ||
      (element?.tagName === 'INPUT' && ['text', 'search', ''].includes(element.type));
    const now = Date.now();
    if (
      !textInput ||
      typing.current?.element !== element ||
      now - typing.current.time > TYPING_INTERVAL
    ) {
      state.past.push(state.present);
      if (state.past.length > HISTORY_LIMIT) state.past.shift();
    }
    typing.current = textInput ? { element, time: now } : null;
    state.future = [];
    publish(next);
  };
  const undo = () => {
    if (!state.past.length) return;
    typing.current = null;
    state.future.push(state.present);
    publish(state.past.pop());
  };
  const redo = () => {
    if (!state.future.length) return;
    typing.current = null;
    state.past.push(state.present);
    publish(state.future.pop());
  };
  return {
    change,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    endTyping: () => {
      typing.current = null;
    }
  };
}
