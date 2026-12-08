// ============================================================================
// PEDALGOGUE CONSERVATORY — "LISTENING FROM AFAR" RECORDER & 6-AXIS CRITIQUE
// Records live browser audio takes via MediaRecorder, plays back objectively
// "from afar", scores across all 6 musicality axes & persists portfolio
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Mic,
  Square,
  Trash2,
  Volume2
} from 'lucide-react';
import { NeckType } from '../../types/pedalSteel';
import {
  computeListeningCompositeScore,
  createDefaultRubricScores,
  deleteListeningPortfolioEntry,
  exportListeningPortfolioMarkdown,
  identifyRubricExtremes,
  LISTENING_FROM_AFAR_AXES,
  ListeningFromAfarEntry,
  loadListeningPortfolio,
  RubricAxisId,
  saveListeningPortfolioEntry
} from '../../theory/listeningFromAfarStudio';
import { ConceptSendMenu } from './ConceptSendMenu';

interface ListeningFromAfarPanelProps {
  activeKey: string;
  activeNeck: NeckType;
  tierId?: number;
  onCompleteCritique: (entry: ListeningFromAfarEntry) => void;
}

export const ListeningFromAfarPanel: React.FC<ListeningFromAfarPanelProps> = ({
  activeKey,
  activeNeck,
  tierId = 0,
  onCompleteCritique
}) => {
  const [title, setTitle] = useState(`${activeNeck.toUpperCase()} Etude / Improv Take in ${activeKey}`);
  const [scores, setScores] = useState<Record<RubricAxisId, 1 | 2 | 3 | 4 | 5>>(
    () => createDefaultRubricScores()
  );
  const [reflectionNotes, setReflectionNotes] = useState('');
  const [actionGoal, setActionGoal] = useState('');
  const [portfolio, setPortfolio] = useState<ListeningFromAfarEntry[]>(() =>
    loadListeningPortfolio()
  );

  // MediaRecorder state
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recError, setRecError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingUrlRef = useRef<string | null>(null);

  useEffect(() => {
    setTitle(`${activeNeck.toUpperCase()} Study Take in ${activeKey}`);
  }, [activeKey, activeNeck]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach(t => t.stop());
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    };
  }, []);

  const startRecording = async () => {
    setRecError(null);
    setSavedBanner(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecError(
        'Browser MediaRecorder unavailable here—you can still record on external hardware and log your 6-Axis Critique below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      recorderRef.current = mr;

      mr.ondataavailable = ev => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
        const url = URL.createObjectURL(blob);
        recordingUrlRef.current = url;
        setRecordingUrl(url);
        stream.getTracks().forEach(t => t.stop());
      };

      setElapsedSec(0);
      mr.start();
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setElapsedSec(s => s + 1);
      }, 1000);
    } catch (err) {
      setRecError(
        err instanceof Error
          ? `Microphone permission denied or unavailable (${err.message}). External takes can still be scored below.`
          : 'Could not start audio capture.'
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const compositeScore = computeListeningCompositeScore(scores);
  const extremes = identifyRubricExtremes(scores);

  const handleSaveEntry = () => {
    const entry: ListeningFromAfarEntry = {
      id: `lfa_${Date.now()}`,
      createdAtISO: new Date().toISOString(),
      title: title.trim() || `${activeNeck.toUpperCase()} Take (${activeKey})`,
      tierId,
      keyCenter: activeKey,
      neck: activeNeck,
      durationSec: Math.max(elapsedSec, 15),
      scores: { ...scores },
      compositeScore,
      weakestAxis: extremes.weakestAxis,
      strongestAxis: extremes.strongestAxis,
      reflectionNotes,
      actionGoal
    };
    const updated = saveListeningPortfolioEntry(entry);
    setPortfolio(updated);
    onCompleteCritique(entry);
    setSavedBanner(`Saved "${entry.title}" (${compositeScore}%) & awarded +100 XP!`);
  };

  const handleExportMd = () => {
    const md = exportListeningPortfolioMarkdown(portfolio);
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `listening_from_afar_portfolio_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">
              "Listening From Afar" Recorder &amp; 6-Axis Self-Critique ({activeKey} · {activeNeck.toUpperCase()})
            </h2>
            <p className="text-xs text-[var(--pg-text-muted)]">
              Record a 30–60s take, step mentally away from your steel, listen back objectively as an outside listener, and score all 6 axes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-xs font-mono font-bold text-[var(--pg-accent-amber)]">
              Composite: {compositeScore}%
            </div>
            <ConceptSendMenu
              compact
              payload={{
                kind: 'progression',
                title: `${activeNeck.toUpperCase()} Practice Context (${activeKey})`,
                root: activeKey,
                keyCenter: activeKey,
                recommendedNeck: activeNeck,
                sourceLabel: 'Listening From Afar Studio'
              }}
            />
          </div>
        </div>

        {/* Capture Controls */}
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 flex flex-wrap items-center gap-3">
          {!isRecording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              className="luthier-btn-primary min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Mic className="w-4 h-4" /> Record Live Take
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold bg-rose-600 text-white inline-flex items-center gap-1.5 animate-pulse"
            >
              <Square className="w-3.5 h-3.5" /> Stop Recording ({elapsedSec}s)
            </button>
          )}

          <input
            type="text"
            aria-label="Recording Title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="flex-1 min-w-[200px] min-h-[40px] px-3 py-1.5 rounded-lg text-xs bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
            placeholder="Take title (e.g. E9 Blues Turnaround)"
          />

          {recordingUrl && (
            <div className="w-full flex items-center gap-2 pt-2 border-t border-[var(--pg-border)]">
              <Volume2 className="w-4 h-4 text-[var(--pg-accent-amber)] shrink-0" />
              <audio controls src={recordingUrl} className="w-full h-9" />
            </div>
          )}

          {recError && (
            <p className="w-full text-[11px] text-amber-300">{recError}</p>
          )}
        </div>

        {/* 6-Axis Rubric Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {LISTENING_FROM_AFAR_AXES.map(axis => {
            const val = scores[axis.id];
            return (
              <div
                key={axis.id}
                className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{axis.label}</span>
                  <span className="font-mono text-xs font-bold text-[var(--pg-accent-amber)]">
                    {val} / 5
                  </span>
                </div>
                <p className="text-[11px] text-[var(--pg-text-muted)]">{axis.prompt}</p>
                <p className="text-[10px] text-amber-300/90">
                  <strong>Steel Check:</strong> {axis.pedalSteelCue}
                </p>
                <div className="flex items-center gap-1.5 pt-1">
                  {([1, 2, 3, 4, 5] as const).map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setScores(prev => ({ ...prev, [axis.id]: n }))}
                      className={`flex-1 min-h-[38px] rounded-lg text-xs font-bold border transition ${
                        val === n
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Written Reflection & Goal */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold">Objective "From Afar" Observation</label>
            <textarea
              rows={2}
              value={reflectionNotes}
              onChange={e => setReflectionNotes(e.target.value)}
              placeholder="What jumped out when listening as an uninvolved listener?"
              className="w-full rounded-lg p-2.5 text-xs bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold">Single Concrete Adjustment for Next Take</label>
            <textarea
              rows={2}
              value={actionGoal}
              onChange={e => setActionGoal(e.target.value)}
              placeholder={`e.g. Leave 2 beats of silence after bar 4; focus on ${extremes.weakestAxis}`}
              className="w-full rounded-lg p-2.5 text-xs bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[var(--pg-text-muted)]">
            Strongest: <strong>{extremes.strongestAxis}</strong> · Focus Next:{' '}
            <strong className="text-[var(--pg-accent-amber)]">{extremes.weakestAxis}</strong>
          </div>
          <button
            type="button"
            onClick={handleSaveEntry}
            className="luthier-btn-primary min-h-[44px] px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Save Critique to Portfolio (+100 XP)
          </button>
        </div>

        {savedBanner && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200">
            {savedBanner}
          </div>
        )}
      </div>

      {/* Saved Critique Portfolio */}
      <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold">
            Permanent Conservatory Listening Portfolio ({portfolio.length})
          </h3>
          <button
            type="button"
            onClick={handleExportMd}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Portfolio (.md)
          </button>
        </div>

        {portfolio.length === 0 ? (
          <p className="text-xs text-[var(--pg-text-muted)]">
            No critiques logged yet. Record a take above and save your 6-axis review.
          </p>
        ) : (
          <div className="space-y-2">
            {portfolio.slice(0, 8).map(entry => (
              <div
                key={entry.id}
                className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold">
                    {entry.title}{' '}
                    <span className="font-mono text-[var(--pg-accent-amber)] ml-1">
                      {entry.compositeScore}%
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--pg-text-muted)]">
                    {entry.createdAtISO.slice(0, 10)} · Key {entry.keyCenter} · Focus Next:{' '}
                    {entry.weakestAxis}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Delete critique ${entry.title}`}
                  onClick={() => setPortfolio(deleteListeningPortfolioEntry(entry.id))}
                  className="p-2 rounded-lg border border-[var(--pg-border)] hover:border-rose-500/50 text-[var(--pg-text-muted)] hover:text-rose-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
