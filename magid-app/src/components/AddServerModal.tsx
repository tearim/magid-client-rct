import { useId, useRef, useState, type FormEvent } from 'react';
import { useDialogFocus } from '../ui/useDialogFocus';
import { parseServerAddress } from '../lib/servers';

interface Props {
  connectDisabled?: boolean;
  /** Connects to the address; the server joins the remembered ones once its session is there. */
  onConnect: (url: string) => void;
  onClose: () => void;
}

/** The client lobby's "add a new server": asks for its address and connects to it. */
export function AddServerModal({ connectDisabled, onConnect, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const [address, setAddress] = useState('');
  const [invalid, setInvalid] = useState(false);
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (connectDisabled) return;
    const url = parseServerAddress(address);
    if (!url) { setInvalid(true); return; }
    onClose();
    onConnect(url);
  };

  return (
    <div className="mg-backdrop mg-chrome" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="mg-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
        <form className="mg-modal__body" onSubmit={submit} noValidate>
          <h2 id={`${id}-title`} className="mg-modal__title">Add a server</h2>
          <label className="mg-field">
            <span className="mg-field__label">Server address</span>
            <input
              type="text"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className="mg-input mg-ghost"
              placeholder="http://localhost:8090"
              value={address}
              onChange={(e) => { setAddress(e.target.value); setInvalid(false); }}
              aria-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
            />
          </label>
          {invalid && (
            <p id={`${id}-error`} className="mg-msg mg-msg--danger" role="alert" style={{ margin: 0 }}>
              Please enter a full address, starting with http:// or https://
            </p>
          )}
          <div className="mg-modal__actions" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="mg-btn mg-btn--sm mg-ghost mg-btn--confirm"
                    style={{ marginRight: 0 }}
                    disabled={connectDisabled || !address.trim()}>Connect</button>
            <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
