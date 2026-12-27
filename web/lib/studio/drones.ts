// Drone shows: the 2D sky preview (event presets) and the 4-step show planner.
import { EVT } from '@/lib/content/drones';
import { byId, children, h, input, qsa, setKids } from './dom';
import { RM } from './env';
import { Swarm } from './swarm';

export class DroneSky {
  readonly swarm: Swarm;
  private auto = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private step = 0;

  constructor() {
    this.swarm = new Swarm(byId<HTMLCanvasElement>('sky'), innerWidth < 600 ? 520 : 820);
    const evt = byId('evt');
    evt.addEventListener('change', (e) => {
      if (e.target instanceof HTMLInputElement) this.set(e.target.value);
    });
    evt.addEventListener('pointerdown', () => clearInterval(this.timer));
    this.planner();
  }

  set(v: string): void {
    const e = EVT.find((a) => a[0] === v);
    if (!e) return;
    this.swarm.set(e[2]);
    byId('skyt').textContent = e[1];
  }

  /** Auto-cycle the presets until the visitor touches them or starts planning. */
  cycle(): void {
    if (RM) return;
    this.timer = setInterval(() => {
      if (this.step > 0) return;
      this.auto = (this.auto + 1) % EVT.length;
      input('evt-' + EVT[this.auto][0]).checked = true;
      this.set(EVT[this.auto][0]);
    }, 4200);
  }

  private planner(): void {
    const steps = qsa('#dform .step');
    const show = (): void => {
      const st = this.step;
      steps.forEach((s, i) => s.classList.toggle('on', i === st));
      children(byId('dsteps')).forEach((s, i) => s.classList.toggle('on', i <= st));
      byId('dback').style.visibility = st ? 'visible' : 'hidden';
      byId('dnext').textContent = st === 3 ? 'Send request' : 'Continue';
      if (st === 3) {
        const e = EVT.find((a) => input('evt-' + a[0]).checked);
        byId('dsum').textContent = `${e ? e[1] : ''} · ${input('dcount').value} drones · ${input('dcity').value || 'city to confirm'} · ${input('ddate').value || 'date to confirm'} · ${byId<HTMLSelectElement>('dbudget').value}`;
      }
    };
    const hint = (): void => {
      const n = +input('dcount').value;
      byId('dcountv').textContent = String(n);
      byId('dhint').textContent =
        n <= 150 ? 'Good for private weddings and intimate venues.' : n <= 400 ? 'Fits logos, text and simple 3D shapes for brand events.' : 'Stadium scale: detailed portraits, animated 3D and multi-act shows.';
    };
    input('dcount').addEventListener('input', hint);
    hint();
    byId('dback').onclick = () => {
      this.step = Math.max(0, this.step - 1);
      show();
    };
    byId('dform').addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.step < 3) {
        this.step++;
        show();
        return;
      }
      const email = input('demail');
      if (!email.value || !email.checkValidity()) {
        email.focus();
        return;
      }
      const name = input('dname').value;
      setKids(
        byId('dsum'),
        h('div', { className: 'done' }, `Thanks${name ? ', ' + name : ''}. On the live site this request goes to the drone shows team. This prototype doesn't send it anywhere yet.`),
      );
    });
    show();
  }
}
