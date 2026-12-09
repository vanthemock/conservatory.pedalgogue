// ============================================================================
// PEDALGOGUE CONSERVATORY — M.M. CAPSTONE EXAM & THESIS MONOGRAPH STUDIO
//   THEO 690: 4-Part Graduate Comprehensive Exam (80% Pass -> 6 Credits + 1500 XP)
//   THEO 699: M.M. Thesis Monograph Compiler & Defense Export (9 Credits + 2000 XP)
// ============================================================================

import React, { useState } from 'react';
import { Award, BookOpenCheck, Download, GraduationCap } from 'lucide-react';
import {
  compileMmThesisMonographMarkdown,
  GRADUATE_COMP_EXAM_QUESTIONS,
  gradeGraduateComprehensiveExam
} from '../../theory/mmCapstoneThesisEngine';
import { loadListeningPortfolio } from '../../theory/listeningFromAfarStudio';
import { ConservatoryMasteryState, markCourseCompleted } from '../masteryLedger';
import { TOTAL_MM_CREDITS } from '../../theory/mmDegreeCurriculumGraph';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';

interface MmCapstoneExamThesisPanelProps {
  masteryState: ConservatoryMasteryState;
  earnedCredits: number;
  rankTitle: string;
  onUpdateMastery: (updater: (prev: ConservatoryMasteryState) => ConservatoryMasteryState) => void;
}

export const MmCapstoneExamThesisPanel: React.FC<MmCapstoneExamThesisPanelProps> = ({
  masteryState,
  earnedCredits,
  rankTitle,
  onUpdateMastery
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [examResult, setExamResult] = useState<ReturnType<typeof gradeGraduateComprehensiveExam> | null>(
    null
  );

  // Thesis Monograph state
  const [thesisTitle, setThesisTitle] = useState(
    'Parsimonious Voice Leading & Acoustic Intonation on the E9/C6 Pedal Steel'
  );
  const [author, setAuthor] = useState('Pedalgogue Conservatory Candidate');
  const [abstract, setAbstract] = useState(
    'Demonstrates how classical 18th-century voice leading, Barry Harris 6th-Diminished harmony, and Neo-Riemannian PLR transformations map onto stationary-bar pedal/knee-lever geometry.'
  );
  const [analyticalFocus, setAnalyticalFocus] = useState(
    'Integrates Schenkerian Schichten reductions, Caplin Sonata syntax, Forte 224-set invariance, and 24-TET spectral bar calibration.'
  );
  const [steelAppendix, setSteelAppendix] = useState(
    'A-pedal R-transforms, E→Eb knee-lever P-transforms, B-pedal 4–3 vocal suspensions, and -14¢/-31¢ sweetened JI tables.'
  );
  const [thesisCompiledNote, setThesisCompiledNote] = useState<string | null>(null);

  const compDone = (masteryState.completedCourseIds || []).includes('THEO_690');
  const thesisDone = (masteryState.completedCourseIds || []).includes('THEO_699');

  const handleSubmitCompExam = () => {
    const res = gradeGraduateComprehensiveExam(answers);
    setExamResult(res);
    if (res.passed) {
      onUpdateMastery(prev => markCourseCompleted(prev, 'THEO_690', 1500));
    }
  };

  const handleCompileThesis = () => {
    const portfolioCount = loadListeningPortfolio().length;
    const md = compileMmThesisMonographMarkdown({
      title: thesisTitle,
      author,
      abstract,
      analyticalFocus,
      pedalSteelAppendix: steelAppendix,
      earnedCredits,
      rankTitle,
      portfolioCount
    });
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mm_thesis_monograph_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onUpdateMastery(prev => markCourseCompleted(prev, 'THEO_699', 2000));
    setThesisCompiledNote('M.M. Thesis Monograph exported (.md) & THEO 699 Defense Credit Awarded (+2,000 XP)!');
  };

  return (
    <section className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 sm:p-5 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)] inline-flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4" />
            M.M. CAPSTONE · THEO 690 COMPREHENSIVE EXAM &amp; THEO 699 THESIS DEFENSE
          </div>
          <h2 className="text-lg font-bold">Graduate Comprehensive Jury &amp; Thesis Studio</h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span
            className={`px-2.5 py-1 rounded border font-bold ${
              compDone
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
            }`}
          >
            THEO 690: {compDone ? 'Passed ✓' : 'Pending'}
          </span>
          <span
            className={`px-2.5 py-1 rounded border font-bold ${
              thesisDone
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
            }`}
          >
            THEO 699: {thesisDone ? 'Defended ✓' : 'Pending'}
          </span>
        </div>
      </div>

      {/* 1. 4-Part Comprehensive Exam */}
      <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
        <ConservatoryMusicalFigure
          title="Thesis Plate I · E9 Pedal Steel PLR & 4–3 Suspension Reference"
          subtitle="A-pedal R-transform (I → vi) and B-pedal 4–3 suspension engraved for defense appendix"
          activeKey="E"
          transposeFromC={false}
          chordSteps={[
            { label: 'I (Open)', midis: [52, 59, 64, 68] },
            { label: 'vi (A-Pedal)', midis: [52, 61, 64, 68] },
            { label: 'IV (A+B)', midis: [52, 61, 64, 69] },
            { label: 'I (Release)', midis: [52, 59, 64, 68] }
          ]}
          conceptPayload={{
            kind: 'progression',
            title: 'M.M. Thesis Plate I: E9 PLR & Suspension',
            root: 'E',
            keyCenter: 'E',
            recommendedNeck: 'e9',
            progressionSlots: [
              { chordSymbol: 'E', midis: [52, 59, 64, 68], beats: 2 },
              { chordSymbol: 'C#m', midis: [52, 61, 64, 68], beats: 2 },
              { chordSymbol: 'A', midis: [52, 61, 64, 69], beats: 2 },
              { chordSymbol: 'E', midis: [52, 59, 64, 68], beats: 2 }
            ],
            sourceLabel: 'M.M. Thesis Monograph Studio'
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-sm flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[var(--pg-accent-amber)]" />
            THEO 690 · 4-Part Graduate Comprehensive Exam (Pass ≥ 80%)
          </div>
          <span className="text-[11px] font-mono text-[var(--pg-text-muted)]">
            {Object.keys(answers).length} / {GRADUATE_COMP_EXAM_QUESTIONS.length} answered
          </span>
        </div>

        <div className="conservatory-scroll max-h-96 overflow-y-auto space-y-3 pr-1">
          {GRADUATE_COMP_EXAM_QUESTIONS.map((q, idx) => {
            const chosen = answers[q.id];
            const fb = examResult?.feedback.find(f => f.questionId === q.id);
            return (
              <div
                key={q.id}
                className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2"
              >
                <div className="text-[10px] font-mono text-[var(--pg-accent-amber)]">{q.part}</div>
                <div className="font-bold">
                  {idx + 1}. {q.prompt}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    const isRight = examResult && optIdx === q.correctIndex;
                    const isWrong = examResult && isPicked && optIdx !== q.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers(prev => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-2.5 py-2 rounded border text-[11px] transition ${
                          isRight
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                            : isWrong
                            ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                            : isPicked
                            ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                            : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {fb && (
                  <div className="text-[11px] text-[var(--pg-text-muted)] pt-1">
                    <strong>{fb.correct ? '✓' : 'Note:'}</strong> {fb.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--pg-border)]">
          {examResult ? (
            <div
              className={`font-bold ${
                examResult.passed ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              Score: {examResult.score}/{examResult.total} ({examResult.pct}%) —{' '}
              {examResult.passed ? 'Passed! THEO 690 + 1,500 XP awarded.' : '80% required.'}
            </div>
          ) : (
            <span className="text-[var(--pg-text-muted)]">
              Complete all 10 comprehensive items to submit.
            </span>
          )}
          <button
            type="button"
            disabled={Object.keys(answers).length < GRADUATE_COMP_EXAM_QUESTIONS.length}
            onClick={handleSubmitCompExam}
            className="luthier-btn-primary px-4 py-2 rounded-lg font-bold disabled:opacity-40"
          >
            Submit Comprehensive Exam
          </button>
        </div>
      </div>

      {/* 2. THEO 699 Thesis Monograph Compiler */}
      <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
        <div className="font-bold text-sm flex items-center gap-1.5">
          <BookOpenCheck className="w-4 h-4 text-[var(--pg-accent-amber)]" />
          THEO 699 · M.M. Thesis Monograph &amp; Copedent Portfolio Compiler
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-semibold">Monograph Title</span>
            <input
              value={thesisTitle}
              onChange={e => setThesisTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Candidate Name</span>
            <input
              value={author}
              onChange={e => setAuthor(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
            />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="font-semibold">Scholarly Abstract</span>
          <textarea
            rows={2}
            value={abstract}
            onChange={e => setAbstract(e.target.value)}
            className="w-full p-2.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
          />
        </label>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-semibold">Chapter I · Analytical Methodology</span>
            <textarea
              rows={2}
              value={analyticalFocus}
              onChange={e => setAnalyticalFocus(e.target.value)}
              className="w-full p-2.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold">Appendix · Pedal Steel Realization Plates</span>
            <textarea
              rows={2}
              value={steelAppendix}
              onChange={e => setSteelAppendix(e.target.value)}
              className="w-full p-2.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
            />
          </label>
        </div>

        <ConservatoryMusicalFigure
          title="Thesis Plate I · E9 Pedal Steel PLR & 4–3 Suspension Reference"
          subtitle="A-pedal R-transform (I → vi) and B-pedal 4–3 suspension engraved for defense appendix"
          activeKey="E"
          transposeFromC={false}
          chordSteps={[
            { label: 'I (Open)', midis: [52, 59, 64, 68] },
            { label: 'vi (A-Pedal)', midis: [52, 61, 64, 68] },
            { label: 'IV (A+B)', midis: [52, 61, 64, 69] },
            { label: 'I (Release)', midis: [52, 59, 64, 68] }
          ]}
          conceptPayload={{
            kind: 'progression',
            title: 'M.M. Thesis Plate I: E9 PLR & Suspension',
            root: 'E',
            keyCenter: 'E',
            recommendedNeck: 'e9',
            progressionSlots: [
              { chordSymbol: 'E', midis: [52, 59, 64, 68], beats: 2 },
              { chordSymbol: 'C#m', midis: [52, 61, 64, 68], beats: 2 },
              { chordSymbol: 'A', midis: [52, 61, 64, 69], beats: 2 },
              { chordSymbol: 'E', midis: [52, 59, 64, 68], beats: 2 }
            ],
            sourceLabel: 'M.M. Thesis Monograph Studio'
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--pg-text-muted)]">
            Embeds degree status ({earnedCredits}/{TOTAL_MM_CREDITS} cr) &amp; Listening-From-Afar count automatically.
          </span>
          <button
            type="button"
            onClick={handleCompileThesis}
            className="luthier-btn-primary px-4 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Compile &amp; Export M.M. Thesis (.md)
          </button>
        </div>

        {thesisCompiledNote && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-2.5 text-emerald-200 font-semibold">
            {thesisCompiledNote}
          </div>
        )}
      </div>
    </section>
  );
};
