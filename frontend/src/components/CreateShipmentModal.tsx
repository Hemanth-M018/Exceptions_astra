import { useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { X } from 'lucide-react';
import type { Branch, CreateShipmentPayload, Priority } from '../types';

gsap.registerPlugin(useGSAP);

interface CreateShipmentModalProps {
  branches: Branch[];
  onClose: () => void;
  onCreate: (payload: CreateShipmentPayload) => Promise<void>;
}

const PAPER_GRADES = [
  '20lb Copy Paper (Letter)',
  '20lb Copy Paper (Legal)',
  'Cardstock 110lb (Ivory)',
  'Glossy Brochure Stock',
  'Recycled Bond 24lb',
  'Laser Printer Paper 28lb',
  'Archival Legal Pads',
];

export function CreateShipmentModal({ branches, onClose, onCreate }: CreateShipmentModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [origin, setOrigin] = useState('SCR');
  const [destination, setDestination] = useState('NYC');
  const [paperGrade, setPaperGrade] = useState(PAPER_GRADES[0]);
  const [quantity, setQuantity] = useState(250);
  const [priority, setPriority] = useState<Priority>('EXPRESS');
  const [carrierUnit, setCarrierUnit] = useState('DM-TRUCK-08');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(modalRef.current, {
          y: 18,
          scale: 0.97,
          opacity: 0,
          duration: 0.4,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: modalRef },
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (origin === destination) {
      setError('Origin and destination branches must differ.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onCreate({
        origin_branch: origin,
        destination_branch: destination,
        paper_grade: paperGrade,
        quantity_reams: Number(quantity),
        priority,
        carrier_unit: carrierUnit.trim() || 'DM-TRUCK-08',
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to dispatch shipment');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ls-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-ship-h">
      <div ref={modalRef} className="ls-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 id="create-ship-h" className="ls-h3">
            Dispatch Paper Shipment
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch dialog"
            className="ls-btn ls-btn--ghost ls-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <p className="ls-pill ls-pill--solid-pink" style={{ marginBottom: '16px', width: '100%' }}>
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="ls-field">
              <label htmlFor="origin-branch" className="ls-label">
                Origin branch
              </label>
              <select
                id="origin-branch"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="ls-select"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="ls-field">
              <label htmlFor="dest-branch" className="ls-label">
                Destination branch
              </label>
              <select
                id="dest-branch"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="ls-select"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="ls-field">
            <label htmlFor="paper-grade" className="ls-label">
              Paper grade
            </label>
            <select
              id="paper-grade"
              value={paperGrade}
              onChange={(e) => setPaperGrade(e.target.value)}
              className="ls-select"
            >
              {PAPER_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '12px' }}>
            <div className="ls-field">
              <label htmlFor="reams-qty" className="ls-label">
                Reams
              </label>
              <input
                id="reams-qty"
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="ls-input"
              />
            </div>
            <div className="ls-field">
              <label htmlFor="ship-prio" className="ls-label">
                Priority
              </label>
              <select
                id="ship-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="ls-select"
              >
                <option value="STANDARD">Standard</option>
                <option value="EXPRESS">Express</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div className="ls-field">
              <label htmlFor="carrier-unit" className="ls-label">
                Carrier unit
              </label>
              <input
                id="carrier-unit"
                type="text"
                value={carrierUnit}
                onChange={(e) => setCarrierUnit(e.target.value)}
                className="ls-input"
              />
            </div>
          </div>

          <div className="ls-field">
            <label htmlFor="dispatch-notes" className="ls-label">
              Dispatch note
            </label>
            <input
              id="dispatch-notes"
              type="text"
              placeholder="Priority client restock from Scranton"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="ls-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', paddingTop: '8px' }}>
            <button type="button" onClick={onClose} className="ls-btn ls-btn--ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ls-btn ls-btn--primary">
              {submitting ? 'Dispatching...' : 'Dispatch shipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
