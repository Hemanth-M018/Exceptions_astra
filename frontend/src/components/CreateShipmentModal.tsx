<<<<<<< HEAD
import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Branch, CreateShipmentPayload, Priority } from '../types';

=======
import { useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { X } from 'lucide-react';
import type { Branch, CreateShipmentPayload, Priority } from '../types';

gsap.registerPlugin(useGSAP);

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
=======
  const modalRef = useRef<HTMLDivElement>(null);
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
  const [origin, setOrigin] = useState('SCR');
  const [destination, setDestination] = useState('NYC');
  const [paperGrade, setPaperGrade] = useState(PAPER_GRADES[0]);
  const [quantity, setQuantity] = useState(250);
  const [priority, setPriority] = useState<Priority>('EXPRESS');
  const [carrierUnit, setCarrierUnit] = useState('DM-TRUCK-08');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

<<<<<<< HEAD
=======
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from(modalRef.current, {
          y: 16,
          opacity: 0,
          duration: 0.4,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
    },
    { scope: modalRef },
  );

>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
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
<<<<<<< HEAD
    <div className="dm-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-ship-h">
      <div className="dm-modal">
=======
    <div className="sk-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-ship-h">
      <div ref={modalRef} className="sk-modal" data-lenis-prevent>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
<<<<<<< HEAD
            marginBottom: '16px',
          }}
        >
          <div>
            <div className="dm-panel-kicker">Checkpoint 1 · Fleet Dispatch</div>
            <h3 id="create-ship-h" className="dm-panel-title">
              Dispatch Paper Shipment
            </h3>
          </div>
=======
            paddingBottom: 'var(--space-4)',
            marginBottom: 'var(--space-4)',
            borderBottom: '1px solid var(--border-soft)',
          }}
        >
          <h3 id="create-ship-h" className="sk-h3">
            Dispatch paper shipment
          </h3>
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch dialog"
<<<<<<< HEAD
            className="dm-btn dm-btn--ghost dm-btn--sm"
          >
            <X size={16} />
=======
            className="sk-btn sk-btn--ghost sk-btn--sm"
          >
            <X size={16} aria-hidden="true" />
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
          </button>
        </div>

        {error && (
<<<<<<< HEAD
          <p className="dm-pill dm-pill--solid-crimson" style={{ marginBottom: '14px', width: '100%' }}>
=======
          <p
            className="sk-pill sk-pill--crimson"
            style={{ marginBottom: 'var(--space-4)', width: '100%' }}
            role="alert"
          >
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
            {error}
          </p>
        )}

<<<<<<< HEAD
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="dm-field">
              <label htmlFor="origin-branch" className="dm-label">
=======
        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 'var(--space-4)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
            <div className="sk-field">
              <label htmlFor="origin-branch" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                Origin branch
              </label>
              <select
                id="origin-branch"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
<<<<<<< HEAD
                className="dm-select"
=======
                className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
<<<<<<< HEAD
            <div className="dm-field">
              <label htmlFor="dest-branch" className="dm-label">
=======
            <div className="sk-field">
              <label htmlFor="dest-branch" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                Destination branch
              </label>
              <select
                id="dest-branch"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
<<<<<<< HEAD
                className="dm-select"
=======
                className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
          </div>

<<<<<<< HEAD
          <div className="dm-field">
            <label htmlFor="paper-grade" className="dm-label">
=======
          <div className="sk-field">
            <label htmlFor="paper-grade" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              Paper grade
            </label>
            <select
              id="paper-grade"
              value={paperGrade}
              onChange={(e) => setPaperGrade(e.target.value)}
<<<<<<< HEAD
              className="dm-select"
=======
              className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
            >
              {PAPER_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

<<<<<<< HEAD
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <div className="dm-field">
              <label htmlFor="reams-qty" className="dm-label">
=======
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 'var(--space-3)',
            }}
          >
            <div className="sk-field">
              <label htmlFor="reams-qty" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                Reams
              </label>
              <input
                id="reams-qty"
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
<<<<<<< HEAD
                className="dm-input"
              />
            </div>
            <div className="dm-field">
              <label htmlFor="ship-prio" className="dm-label">
=======
                className="sk-input"
              />
            </div>
            <div className="sk-field">
              <label htmlFor="ship-prio" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                Priority
              </label>
              <select
                id="ship-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
<<<<<<< HEAD
                className="dm-select"
=======
                className="sk-select"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              >
                <option value="STANDARD">Standard</option>
                <option value="EXPRESS">Express</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
<<<<<<< HEAD
            <div className="dm-field">
              <label htmlFor="carrier-unit" className="dm-label">
=======
            <div className="sk-field">
              <label htmlFor="carrier-unit" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
                Carrier unit
              </label>
              <input
                id="carrier-unit"
                type="text"
                value={carrierUnit}
                onChange={(e) => setCarrierUnit(e.target.value)}
<<<<<<< HEAD
                className="dm-input"
=======
                className="sk-input"
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              />
            </div>
          </div>

<<<<<<< HEAD
          <div className="dm-field">
            <label htmlFor="dispatch-notes" className="dm-label">
=======
          <div className="sk-field">
            <label htmlFor="dispatch-notes" className="sk-label">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              Dispatch note
            </label>
            <input
              id="dispatch-notes"
              type="text"
              placeholder="Priority client restock from Scranton"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
<<<<<<< HEAD
              className="dm-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
            <button type="button" onClick={onClose} className="dm-btn dm-btn--ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="dm-btn dm-btn--primary">
=======
              className="sk-input"
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 'var(--space-3)',
              paddingTop: 'var(--space-3)',
              borderTop: '1px solid var(--border-light)',
            }}
          >
            <button type="button" onClick={onClose} className="sk-btn sk-btn--ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="sk-btn sk-btn--primary">
>>>>>>> cbb0c20cf99c4f0c87108beaf0f9499a9a82639a
              {submitting ? 'Dispatching...' : 'Dispatch shipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
