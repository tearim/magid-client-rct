import { useMagidStore } from '../store/magidStore';
import styles from './WelcomePage.module.css';
import { MagidLogo } from './MagidLogo';

interface Props {
  connectFunction: () => void;
  optionsFunction: () => void;
  connectDisabled?: boolean;
}

export function WelcomePage({ connectFunction, optionsFunction, connectDisabled }: Props) {
  const serverName        = useMagidStore((s) => s.serverName);
  const serverDescription = useMagidStore((s) => s.serverDescription);
  const serverIcon        = useMagidStore((s) => s.serverIcon);

  return (
    <div className={`${styles.root} mg-chrome`}>
      <div className={styles.card}>
        {serverIcon
          ? <img src={serverIcon} className={styles.serverIcon} alt="" aria-hidden="true" />
          : <MagidLogo className={styles.logo} />}

        <h1 className={styles.title}>
          {serverName ?? 'Welcome to the Magid Client'}
        </h1>

        {serverDescription && (
          <p className={styles.body}>{serverDescription}</p>
        )}

        <p className={styles.body}>
          Press <button
            type="button"
            className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
            onClick={connectFunction}
            disabled={connectDisabled}
          >Connect</button> to connect to a Magid server.
          Press <button
            type="button"
            className="mg-btn mg-btn--sm mg-ghost mg-btn--neutral"
            onClick={optionsFunction}
          >Options</button> if you need to set the server address.
        </p>

        <p className={`mg-card mg-msg mg-msg--warning ${styles.warning}`}>
          <span className="mg-msg__icon" aria-hidden="true">⚠</span>
          Be careful with unknown servers — they can contain malicious content.
        </p>
      </div>
    </div>
  );
}
