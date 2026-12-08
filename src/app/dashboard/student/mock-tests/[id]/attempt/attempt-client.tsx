'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Clock,
  ArrowLeft,
  ArrowRight,
  Trophy,
  CheckCircle2,
  Lock,
  Timer,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';

interface Question {
  id: string;
  questionType: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
  timeLimitSeconds: number | null;
}

interface MockTest {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  duration: number;
  negativeMarking: boolean;
  totalMarks: number;
  questions: Question[];
}

export function AttemptClient({ test }: { test: MockTest }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [textAnswers, setTextAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(test.duration * 60);
  const [questionTimeLeft, setQuestionTimeLeft] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const q of test.questions) {
      if (q.timeLimitSeconds && q.timeLimitSeconds > 0) {
        initial[q.id] = q.timeLimitSeconds;
      }
    }
    return initial;
  });
  const [expiredQuestions, setExpiredQuestions] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    score: number;
    totalMarks: number;
    percentage: number;
    hasBroadQuestions?: boolean;
  } | null>(null);

  const selectedRef = useRef(selectedAnswers);
  const textRef = useRef(textAnswers);
  const expiredRef = useRef(expiredQuestions);
  const timeLeftRef = useRef(timeLeft);
  const qTimeRef = useRef(questionTimeLeft);
  const currentIdxRef = useRef(currentIdx);
  const submittedRef = useRef(false);

  selectedRef.current = selectedAnswers;
  textRef.current = textAnswers;
  expiredRef.current = expiredQuestions;
  currentIdxRef.current = currentIdx;

  const handleFinalSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const timedOutQuestionIds = Object.keys(expiredRef.current).filter(
        (id) => expiredRef.current[id]
      );
      const res = await fetch('/api/student/mock-tests/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: test.id,
          answers: selectedRef.current,
          textAnswers: textRef.current,
          timedOutQuestionIds,
          timeTaken: Math.max(0, test.duration * 60 - timeLeftRef.current),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setResult({
          score: data.score,
          totalMarks: data.totalMarks,
          percentage: data.percentage,
          hasBroadQuestions: data.hasBroadQuestions,
        });
      } else {
        submittedRef.current = false;
        alert('Failed to submit test. Please try again.');
      }
    } catch {
      submittedRef.current = false;
      alert('Error submitting test.');
    } finally {
      setSubmitting(false);
    }
  }, [test.id, test.duration]);

  useEffect(() => {
    if (result) return;

    const interval = setInterval(() => {
      // 1. Overall test timer
      const nextTotal = timeLeftRef.current - 1;
      timeLeftRef.current = Math.max(0, nextTotal);
      setTimeLeft(timeLeftRef.current);
      if (nextTotal <= 0) {
        handleFinalSubmit();
        return;
      }

      // 2. Per-question timer for currently active question
      const activeQ = test.questions[currentIdxRef.current];
      if (activeQ && activeQ.timeLimitSeconds && activeQ.timeLimitSeconds > 0 && !expiredRef.current[activeQ.id]) {
        const currentSec = qTimeRef.current[activeQ.id] ?? activeQ.timeLimitSeconds;
        const nextSec = Math.max(0, currentSec - 1);
        qTimeRef.current = { ...qTimeRef.current, [activeQ.id]: nextSec };
        setQuestionTimeLeft(qTimeRef.current);

        if (nextSec <= 0) {
          const nextExpired = { ...expiredRef.current, [activeQ.id]: true };
          expiredRef.current = nextExpired;
          setExpiredQuestions(nextExpired);

          // Auto-advance to the next non-expired question
          const nextForward = test.questions.findIndex(
            (q, idx) => idx > currentIdxRef.current && !nextExpired[q.id]
          );
          const nextAny =
            nextForward !== -1
              ? nextForward
              : test.questions.findIndex((q) => !nextExpired[q.id]);

          if (nextAny !== -1) {
            setCurrentIdx(nextAny);
          }
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [result, test.questions, handleFinalSubmit]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (questionId: string, option: string) => {
    if (expiredQuestions[questionId]) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  const handleTextAnswerChange = (questionId: string, value: string) => {
    if (expiredQuestions[questionId]) return;
    setTextAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  const findAdjacentUnlocked = (direction: -1 | 1) => {
    let idx = currentIdx + direction;
    while (idx >= 0 && idx < test.questions.length) {
      if (!expiredQuestions[test.questions[idx].id]) {
        return idx;
      }
      idx += direction;
    }
    return -1;
  };

  if (result) {
    const answeredCount = test.questions.filter((q) =>
      q.questionType === 'BROAD'
        ? Boolean(textAnswers[q.id]?.trim())
        : Boolean(selectedAnswers[q.id])
    ).length;

    return (
      <div className="max-w-xl mx-auto py-10 px-4 text-center space-y-6 animate-in">
        <div className="w-20 h-20 bg-lime rounded-3xl flex items-center justify-center text-navy mx-auto shadow-elevated">
          <Trophy className="h-10 w-10" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-navy mb-2">Test Completed!</h1>
          <p className="text-muted-foreground">Here is your performance summary for {test.title}.</p>
          {result.hasBroadQuestions && (
            <p className="text-xs font-medium text-primary mt-2 bg-primary-light/60 inline-block px-3 py-1 rounded-full">
              Descriptive / Broad answers submitted for teacher grading. Final score may update after review.
            </p>
          )}
        </div>

        <Card className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-border">
            <div>
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Auto Score</div>
              <div className="text-3xl font-heading font-extrabold text-primary mt-1 tabular-nums">{result.score}</div>
              <div className="text-xs text-muted-foreground mt-0.5">out of {result.totalMarks}</div>
            </div>
            <div className="pt-3 sm:pt-0 sm:pl-4">
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Percentage</div>
              <div
                className={`text-3xl font-heading font-extrabold mt-1 tabular-nums ${
                  result.percentage >= 60 ? 'text-success' : 'text-destructive'
                }`}
              >
                {result.percentage}%
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Auto-graded</div>
            </div>
            <div className="pt-3 sm:pt-0 sm:pl-4">
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Answered</div>
              <div className="text-3xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {answeredCount}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">of {test.questions.length} questions</div>
            </div>
          </div>
        </Card>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild variant="outline">
            <Link href="/dashboard/student/mock-tests">All Mock Tests</Link>
          </Button>
          <Button asChild>
            <Link href="/dashboard/student/results">View Full Results</Link>
          </Button>
        </div>
      </div>
    );
  }

  const currentQ = test.questions[currentIdx];

  if (!currentQ) {
    return (
      <div className="text-center py-12 card p-8 max-w-md mx-auto">
        <p className="text-muted-foreground">No questions found for this test.</p>
        <Button asChild className="mt-4" variant="outline">
          <Link href="/dashboard/student/mock-tests">Return to Tests</Link>
        </Button>
      </div>
    );
  }

  const allExpired = test.questions.every((q) => expiredQuestions[q.id]);
  const isCurrentExpired = !!expiredQuestions[currentQ.id];
  const currentQRemaining =
    currentQ.timeLimitSeconds && currentQ.timeLimitSeconds > 0
      ? questionTimeLeft[currentQ.id] ?? currentQ.timeLimitSeconds
      : null;

  const prevUnlockedIdx = findAdjacentUnlocked(-1);
  const nextUnlockedIdx = findAdjacentUnlocked(1);

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-in">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl bg-navy text-white shadow-elevated">
        <div>
          <h1 className="font-heading text-lg sm:text-xl font-bold text-white">{test.title}</h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-white/75 mt-1">
            <span>
              Question {currentIdx + 1} of {test.questions.length}
            </span>
            {test.negativeMarking && (
              <span className="text-lime font-semibold">• Negative Marking (-1 for wrong MCQ)</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {currentQRemaining !== null && !allExpired && (
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border font-heading font-extrabold text-sm tabular-nums ${
                currentQRemaining <= 10
                  ? 'bg-destructive/90 border-destructive text-white animate-pulse'
                  : 'bg-amber-500/20 border-amber-300/40 text-amber-200'
              }`}
            >
              <Timer className="h-4 w-4" />
              <span>Q Timer: {formatTimer(currentQRemaining)}</span>
            </div>
          )}
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-lime font-heading font-extrabold text-base tabular-nums">
            <Clock className="h-4 w-4" />
            <span>Total: {formatTimer(timeLeft)}</span>
          </div>
        </div>
      </div>

      {allExpired ? (
        <Card className="p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="font-heading text-xl font-bold text-navy">All Question Timers Ended</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Time has expired for every question in this test. Submit now to record your answers.
          </p>
          <Button variant="accent" disabled={submitting} onClick={handleFinalSubmit}>
            {submitting ? 'Submitting...' : 'Submit Test'}
          </Button>
        </Card>
      ) : isCurrentExpired ? (
        <Card className="p-8 text-center space-y-4 border-destructive/40 bg-destructive/5">
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <h2 className="font-heading text-xl font-bold text-navy">Question Time Expired</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            The allotted time for this question has ended, so you can no longer appear for or answer it.
          </p>
        </Card>
      ) : (
        /* Question Card */
        <Card>
          <CardHeader className="pb-4 border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary-light text-primary">
                  {currentQ.questionType === 'BROAD' ? 'Broad / Descriptive' : 'MCQ'}
                </span>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-muted text-navy">
                  Marks: +{currentQ.marks} {currentQ.questionType !== 'BROAD' && test.negativeMarking ? '/ -1' : ''}
                </span>
              </div>
              {currentQRemaining !== null && (
                <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Locks permanently when timer hits 00:00
                </span>
              )}
            </div>
            <CardTitle className="text-base sm:text-lg font-semibold leading-relaxed text-navy pt-3 whitespace-pre-wrap">
              {currentQ.question}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {currentQ.questionType === 'BROAD' ? (
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Your Descriptive Answer
                </label>
                <textarea
                  rows={7}
                  disabled={isCurrentExpired}
                  value={textAnswers[currentQ.id] || ''}
                  onChange={(e) => handleTextAnswerChange(currentQ.id, e.target.value)}
                  placeholder="Write your complete answer here before the timer expires..."
                  className="w-full rounded-xl border border-input bg-white p-4 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
                />
                <div className="text-xs text-muted-foreground text-right">
                  {(textAnswers[currentQ.id] || '').length} characters
                </div>
              </div>
            ) : (
              (['A', 'B', 'C', 'D'] as const).map((optKey) => {
                const optText = (currentQ as any)[`option${optKey}`];
                if (!optText) return null;
                const isSelected = selectedAnswers[currentQ.id] === optKey;
                return (
                  <button
                    key={optKey}
                    type="button"
                    disabled={isCurrentExpired}
                    onClick={() => handleSelectOption(currentQ.id, optKey)}
                    className={`w-full text-left p-4 rounded-xl border text-sm transition-all flex items-center gap-3.5 disabled:opacity-50 ${
                      isSelected
                        ? 'border-primary bg-primary-light/80 text-navy font-semibold shadow-sm'
                        : 'border-border bg-white hover:border-primary/40 hover:bg-primary-light/30 text-foreground'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 transition-colors ${
                        isSelected ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {optKey}
                    </span>
                    <span className="flex-1 leading-relaxed">{optText}</span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {/* Navigation Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Button
          variant="outline"
          disabled={prevUnlockedIdx === -1}
          onClick={() => {
            if (prevUnlockedIdx !== -1) setCurrentIdx(prevUnlockedIdx);
          }}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {nextUnlockedIdx !== -1 && (
            <Button onClick={() => setCurrentIdx(nextUnlockedIdx)}>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          <Button variant="accent" disabled={submitting} onClick={handleFinalSubmit}>
            {submitting ? 'Submitting...' : 'Submit Test'}
          </Button>
        </div>
      </div>

      {/* Question Palette */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Question Palette
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-navy inline-block" /> Answered
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-primary-light inline-block" /> Open
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-destructive/20 border border-destructive/40 inline-block" /> Locked / Timed Out
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {test.questions.map((q, i) => {
            const isAnswered =
              q.questionType === 'BROAD'
                ? Boolean(textAnswers[q.id]?.trim())
                : Boolean(selectedAnswers[q.id]);
            const isExpired = !!expiredQuestions[q.id];
            const isCurrent = i === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                disabled={isExpired}
                title={isExpired ? 'Time expired — locked' : `Go to Question ${i + 1}`}
                onClick={() => {
                  if (!isExpired) setCurrentIdx(i);
                }}
                className={`w-9 h-9 rounded-xl text-xs font-bold transition-all tabular-nums flex items-center justify-center gap-0.5 ${
                  isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''
                } ${
                  isExpired
                    ? 'bg-destructive/15 text-destructive border border-destructive/30 cursor-not-allowed opacity-75'
                    : isAnswered
                    ? 'bg-navy text-lime'
                    : 'bg-primary-light/70 text-navy hover:bg-primary-light'
                }`}
              >
                {isExpired ? <Lock className="h-3.5 w-3.5" /> : i + 1}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
