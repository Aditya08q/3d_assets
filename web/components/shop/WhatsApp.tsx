import { testMode } from '@/lib/server/mode';
import Icon from './Icon';

type Props = { number: string; text: string; label?: string; float?: boolean };
/** Opens a WhatsApp chat with the message typed in. Hidden until the shop has a number; test mode shows where it will be. */
export default function WhatsApp({ number, text, label = 'Ask on WhatsApp', float = false }: Props) {
  if (!number)
    return testMode() && !float ? (
      <span className="btn off" title="Add your WhatsApp number in the admin panel, under Shop details">
        <Icon name="chat" />
        {'WhatsApp button (waiting for your number)'}
      </span>
    ) : null;
  return (
    <a className={float ? 'wa' : 'btn'} href={`https://wa.me/${number}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" aria-label={float ? label : undefined}>
      <Icon name="chat" />
      {float ? null : label}
    </a>
  );
}
