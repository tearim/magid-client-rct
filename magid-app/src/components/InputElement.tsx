import {type CSSProperties, type ReactNode, useEffect, useRef} from 'react';
import { useId } from 'react';
import { parseMagidCss, type DetachedElementResponse } from '@magiden/client-core';
import { useMagidStore, useMagidStoreApi } from '../store/magidStore';
import {useDebounce} from "../hooks/useDebounce.ts";
import { useImpliedClasses } from '../hooks/useImpliedClasses';

interface Props {
  data: DetachedElementResponse;
}

interface InputTypeProps {
  id: string;
  name: string;
  value: string;
  className: string;
  style: CSSProperties | undefined;
  onChange: (value: string) => void;
  isAsync: boolean;
}

// Single source of truth: maps input-type → renderer. Add new input types here only.
const INPUT_TYPE_RENDERERS: Record<string, (props: InputTypeProps) => ReactNode> = {
  text: ({ id, name, value, className, style, onChange }) => (
    <input
      id={id}
      name={`user-input-${name}`}
      type="text"
      value={value}
      className={className}
      style={style}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
  number: ({ id, name, value, className, style, onChange }) => (
    <input
      id={id}
      name={`user-input-${name}`}
      type="number"
      value={value}
      className={className}
      style={style}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
  // type="text-area": several lines; Enter starts a new line, it doesn't send
  'text-area': ({ id, name, value, className, style, onChange }) => (
    <textarea
      id={id}
      name={`user-input-${name}`}
      value={value}
      className={className}
      style={style}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
  checkbox: ({ id, name, value, className, style, onChange }) => (
    <input
      id={id}
      name={`user-input-${name}`}
      type="checkbox"
      checked={value === 'true'}
      className={className}
      style={style}
      onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
    />
  ),
};

export function InputElement({ data }: Props) {
  const id = useId();
  const name = data['input-name'] ?? '';
  const value = useMagidStore((s) => s.userInputs[name] ?? '');
  const setUserInput = useMagidStore((s) => s.setUserInput);
  const storeApi = useMagidStoreApi();
  const debouncedValue = useDebounce(value, 500);
  const firstRun = useRef(true);
  const inputClass = useImpliedClasses(data.class);

  const inputType = data['input-type'] ?? 'text';
  const isAsync = (data['input-async'] ?? "").toLowerCase() === 'true';
  const render = INPUT_TYPE_RENDERERS[inputType];

  // before the early return below: a hook must run on every render, also for an unknown input-type
  useEffect(() => {
    if ( firstRun.current ) {
      firstRun.current = false;
      return;
    }
    // Only trigger the command if it's async AND the debounced value actually changed
    if (isAsync && debouncedValue) {
     void storeApi.getState().sendCommand('update-symbol');
    }
  }, [debouncedValue, isAsync, storeApi]);

  if (!render) {
    console.warn(`[magid] Unknown input-type: ${inputType}`);
    return null;
  }

  const style = data.css ? parseMagidCss(data.css) : undefined;
  const className = ['magid-input-element', inputClass].filter(Boolean).join(' ');
  const handleChange = (newValue: string) => {
    setUserInput(name, newValue)
    if ( isAsync ) {
      console.log("async")
    }
  };

  return (
    <span className="magid-input-wrapper">
      {data['input-label'] && <label htmlFor={id}>{data['input-label']}</label>}
      {render({ id, name, value, className, style, onChange: handleChange, isAsync })}
    </span>
  );
}
