import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AdjustInventoryPayload, Branch, ConsumeInventoryPayload } from '../types';

const PAPER_GRADES = [
  '20lb Copy Paper (Letter)',
  '20lb Copy Paper (Legal)',
  'Cardstock 110lb (Ivory)',
  'Glossy Brochure Stock',
  'Recycled Bond 24lb',
  'Laser Printer Paper 28lb',
  'Archival Legal Pads',
];

interface ConsumeInventoryModalProps {
  branches: Branch[];
  defaultBranch?: string;
  defaultGrade?: string;
  onClose: () => void;
  onConsume: (payload: ConsumeInventoryPayload) => Promise<void>;
  onAdjust: (payload: AdjustInventoryPayload) => Promise<void>;
}

export function ConsumeInventoryModal({
  branches,
  defaultBranch,
  defaultGrade,
  onClose,
  onConsume,
  onAdjust,
}: ConsumeInventoryModalProps) {
  const [mode, setMode] = useState<'consume' | 'adjust'>('consume');
  const [branchCode, setBranchCode] = useState(defaultBranch ?? 'STM');
  const [paperGrade, setPaperGrade] = useState(defaultGrade ?? PAPER_GRADES[0]);
  const [reams, setReams] = useState(65);
  const [reorderPoint, setReorderPoint] = useState(140);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'consume') {
        await onConsume({
          branch_code: branchCode,
          paper_grade: paperGrade,
          reams_consumed: Number(reams),
          note: note.trim(),
        });
      } else {
        await onAdjust({
          branch_code: branchCode,
          paper_grade: paperGrade,
          on_hand_reams: Number(reams),
          reorder_point_reams: Number(reorderPoint),
          note: note.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inventory update failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dm-backdrop" role="dialog" aria-modal="true" aria-labelledby="inv-modal-h">
      <div className="dm-modal">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <div>
            <div className="dm-panel-kicker">Checkpoint 2 · Stock Ledger</div>
            <h3 id="inv-modal-h" className="dm-panel-title">
              Update Branch Inventory
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inventory dialog"
            className="dm-btn dm-btn--ghost dm-btn--sm"
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
          <button
            type="button"
            onClick={() => setMode('consume')}
            className={`dm-btn dm-btn--sm ${mode === 'consume' ? 'dm-btn--primary' : 'dm-btn--ghost'}`}
          >
            Record Consumption
          </button>
          <button
            type="button"
            onClick={() => setMode('adjust')}
            className={`dm-btn dm-btn--sm ${mode === 'adjust' ? 'dm-btn--primary' : 'dm-btn--ghost'}`}
          >
            Cycle Count / Reorder Point
          </button>
        </div>

        {error && (
          <p className="dm-pill dm-pill--solid-crimson" style={{ marginBottom: '14px', width: '100%' }}>
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div className="dm-field">
            <label htmlFor="inv-branch" className="dm-label">
              Branch
            </label>
            <select
              id="inv-branch"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              className="dm-select"
            >
              {branches.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.code} — {b.city} ({b.role})
                </option>
              ))}
            </select>
          </div>

          <div className="dm-field">
            <label htmlFor="inv-grade" className="dm-label">
              Paper grade
            </label>
            <select
              id="inv-grade"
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

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: mode === 'adjust' ? '1fr 1fr' : '1fr',
              gap: '10px',
            }}
          >
            <div className="dm-field">
              <label htmlFor="inv-qty" className="dm-label">
                {mode === 'consume' ? 'Reams consumed' : 'Set on-hand reams'}
              </label>
              <input
                id="inv-qty"
                type="number"
                min={mode === 'consume' ? 1 : 0}
                max={50000}
                value={reams}
                onChange={(e) => setReams(Number(e.target.value))}
                className="dm-input"
              />
            </div>

            {mode === 'adjust' && (
              <div className="dm-field">
                <label htmlFor="inv-rop" className="dm-label">
                  Reorder point (reams)
                </label>
                <input
                  id="inv-rop"
                  type="number"
                  min={0}
                  max={50000}
                  value={reorderPoint}
                  onChange={(e) => setReorderPoint(Number(e.target.value))}
                  className="dm-input"
                />
              </div>
            )}
          </div>

          <div className="dm-field">
            <label htmlFor="inv-note" className="dm-label">
              Reason / note
            </label>
            <input
              id="inv-note"
              type="text"
              placeholder={
                mode === 'consume'
                  ? 'Client bulk contract draw'
                  : 'Physical shelf reconciliation'
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="dm-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '6px' }}>
            <button type="button" onClick={onClose} className="dm-btn dm-btn--ghost">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="dm-btn dm-btn--primary">
              {submitting
                ? 'Saving...'
                : mode === 'consume'
                  ? 'Log consumption'
                  : 'Apply adjustment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
