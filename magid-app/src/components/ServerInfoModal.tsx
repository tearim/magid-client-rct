import { useId, useRef } from 'react';
import { useDialogFocus } from '../ui/useDialogFocus';
import type { ServerEntry } from '../prefs/prefHelper';
import { serverLabel } from '../lib/servers';
import styles from './ServerInfoModal.module.css';

interface Props {
  server: ServerEntry;
  onClose: () => void;
}

/** What the client remembers about a server: its name, its address and the stories last played there. */
export function ServerInfoModal({ server, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const id = useId();

  return (
    <div className="mg-backdrop mg-chrome" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} className="mg-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}>
        <div className="mg-modal__body">
          <h2 id={`${id}-title`} className="mg-modal__title">{serverLabel(server)}</h2>
          <div className="mg-field">
            <span className="mg-field__label">Address</span>
            <p className={styles.address}>{server.url}</p>
          </div>
          <div className="mg-field">
            <span className="mg-field__label" id={`${id}-stories`}>Last played</span>
            {server.stories.length > 0 ? (
              <ul className={styles.stories} aria-labelledby={`${id}-stories`}>
                {server.stories.map(({ path, name }) => (
                  <li key={path} className={styles.story}>
                    {name || path.split(/[\\/]/).pop() || path}
                    <span className={styles.file}>{path}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mg-field__hint">No story chosen here yet.</p>}
          </div>
          <div className="mg-modal__actions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral" style={{ marginRight: 0 }}
                    onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
