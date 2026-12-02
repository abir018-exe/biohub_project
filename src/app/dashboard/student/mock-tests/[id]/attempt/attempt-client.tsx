'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Clock, ArrowLeft, ArrowRight, Trophy, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

interface Question {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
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
  const router = useRouter();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(test.duration * 60);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; totalMarks: number; percentage: number } | null>(null);

  useEffect(() => {
    if (result) return;
    if (timeLeft <= 0) {
      handleFinalSubmit();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, result]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (questionId: string, option: string) => {
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  const handleFinalSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/student/mock-tests/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testId: test.id,
          answers: selectedAnswers,
          timeTaken: test.duration * 60 - timeLeft,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setResult({
          score: data.score,
          totalMarks: data.totalMarks,
          percentage: data.percentage,
        });
      } else {
        alert('Failed to submit test. Please try again.');
      }
    } catch {
      alert('Error submitting test.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="max-w-xl mx-auto py-10 px-4 text-center space-y-6 animate-in">
        <div className="w-20 h-20 bg-lime rounded-3xl flex items-center justify-center text-navy mx-auto shadow-elevated">
          <Trophy className="h-10 w-10" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-navy mb-2">Test Completed!</h1>
          <p className="text-muted-foreground">Here is your performance summary for {test.title}.</p>
        </div>

        <Card className="p-6">
          <div className="grid grid-cols-3 gap-4 divide-x divide-border">
            <div>
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Your Score</div>
              <div className="text-3xl font-heading font-extrabold text-primary mt-1 tabular-nums">{result.score}</div>
              <div className="text-xs text-muted-foreground mt-0.5">out of {result.totalMarks}</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Percentage</div>
              <div
                className={`text-3xl font-heading font-extrabold mt-1 tabular-nums ${
                  result.percentage >= 60 ? 'text-success' : 'text-destructive'
                }`}
              >
                {result.percentage}%
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">Accuracy</div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Answered</div>
              <div className="text-3xl font-heading font-extrabold text-navy mt-1 tabular-nums">
                {Object.keys(selectedAnswers).length}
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
              <span className="text-lime font-semibold">• Negative Marking (-1)</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-lime font-heading font-extrabold text-base tabular-nums self-start sm:self-center">
          <Clock className="h-4 w-4" />
          <span>{formatTimer(timeLeft)}</span>
        </div>
      </div>

      {/* Question Card */}
      <Card>
        <CardHeader className="pb-4 border-b border-border/60">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary-light text-primary">
              Marks: +{currentQ.marks} {test.negativeMarking ? '/ -1' : ''}
            </span>
          </div>
          <CardTitle className="text-base sm:text-lg font-semibold leading-relaxed text-navy pt-3">
            {currentQ.question}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-5">
          {(['A', 'B', 'C', 'D'] as const).map((optKey) => {
            const optText = (currentQ as any)[`option${optKey}`];
            const isSelected = selectedAnswers[currentQ.id] === optKey;
            return (
              <button
                key={optKey}
                type="button"
                onClick={() => handleSelectOption(currentQ.id, optKey)}
                className={`w-full text-left p-4 rounded-xl border text-sm transition-all flex items-center gap-3.5 ${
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
          })}
        </CardContent>
      </Card>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-1">
        <Button
          variant="outline"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft className="h-4 w-4" />
          Previous
        </Button>

        <div className="flex items-center gap-2">
          {currentIdx < test.questions.length - 1 ? (
            <Button onClick={() => setCurrentIdx((i) => Math.min(test.questions.length - 1, i + 1))}>
              Next
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="accent" disabled={submitting} onClick={handleFinalSubmit}>
              {submitting ? 'Submitting...' : 'Submit Test'}
            </Button>
          )}
        </div>
      </div>

      {/* Question Palette */}
      <Card className="p-5">
        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          Question Palette
        </div>
        <div className="flex flex-wrap gap-2">
          {test.questions.map((q, i) => {
            const isAnswered = !!selectedAnswers[q.id];
            const isCurrent = i === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(i)}
                className={`w-9 h-9 rounded-xl text-xs font-bold transition-all tabular-nums ${
                  isCurrent ? 'ring-2 ring-primary ring-offset-2' : ''
                } ${
                  isAnswered
                    ? 'bg-navy text-lime'
                    : 'bg-primary-light/70 text-navy hover:bg-primary-light'
                }`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
