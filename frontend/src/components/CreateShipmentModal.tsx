import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Branch, CreateShipmentPayload, Priority } from '../types';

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
  const [origin, setOrigin] = useState('SCR');
  const [destination, setDestination] = useState('NYC');
  const [paperGrade, setPaperGrade] = useState(PAPER_GRADES[0]);
  const [quantity, setQuantity] = useState(250);
  const [priority, setPriority] = useState<Priority>('EXPRESS');
  const [carrierUnit, setCarrierUnit] = useState('DM-TRUCK-08');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
    <div className="dm-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-ship-h">
      <div className="dm-modal">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '16px',
          }}
        >
          <div>
            <div className="dm-panel-kicker">Checkpoint 1 · Fleet Dispatch</div>
            <h3 id="create-ship-h" className="dm-panel-title">
              Dispatch Paper Shipment
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dispatch dialog"
            className="dm-btn dm-btn--ghost dm-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        {error && (
          <p className="dm-pill dm-pill--solid-crimson" style={{ marginBottom: '14px', width: '100%' }}>
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="dm-field">
              <label htmlFor="origin-branch" className="dm-label">
                Origin branch
              </label>
              <select
                id="origin-branch"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="dm-select"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
            <div className="dm-field">
              <label htmlFor="dest-branch" className="dm-label">
                Destination branch
              </label>
              <select
                id="dest-branch"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="dm-select"
              >
                {branches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code} — {b.city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="dm-field">
            <label htmlFor="paper-grade" className="dm-label">
              Paper grade
            </label>
            <select
              id="paper-grade"
              value={paperGrade}
              onChange={(e) => setPaperGrade(e.target.value)}
              className="dm-select"
            >
              {PAPER_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <div className="dm-field">
              <label htmlFor="reams-qty" className="dm-label">
                Reams
              </label>
              <input
                id="reams-qty"
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="dm-input"
              />
            </div>
            <div className="dm-field">
              <label htmlFor="ship-prio" className="dm-label">
                Priority
              </label>
              <select
                id="ship-prio"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="dm-select"
              >
                <option value="STANDARD">Standard</option>
                <option value="EXPRESS">Express</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div className="dm-field">
              <label htmlFor="carrier-unit" className="dm-label">
                Carrier unit
              </label>
              <input
                id="carrier-unit"
                type="text"
                value={carrierUnit}
                onChange={(e) => setCarrierUnit(e.target.value)}
                className="dm-input"
              />
            </div>
          </div>

          <div className="dm-field">
            <label htmlFor="dispatch-notes" className="dm-label">
              Dispatch note
            </label>
            <input
              id="dispatch-notes"
              type="text"
              placeholder="Priority client restock from Scranton"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="dm-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
            <button type="button" onClick={onClose} className="dm-btn dm-btn--ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="dm-btn dm-btn--primary">
              {submitting ? 'Dispatching...' : 'Dispatch shipment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
