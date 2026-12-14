import React, { useState } from "react";
import { Check, HelpCircle, ShieldCheck, X } from "lucide-react";
import type { AgentAnswerPayload, AgentInputRequest } from "../types/studio";

interface PendingInputCardProps {
  request: AgentInputRequest;
  responseId: string;
  onSubmitAnswer: (
    responseId: string,
    inputRequestId: string,
    answer: AgentAnswerPayload
  ) => void;
  disabled: boolean;
}

export const PendingInputCard: React.FC<PendingInputCardProps> = ({
  request,
  responseId,
  onSubmitAnswer,
  disabled,
}) => {
  const [selectedMap, setSelectedMap] = useState<Record<string, string[]>>({});
  const [textMap, setTextMap] = useState<Record<string, string>>({});

  if (request.status !== "pending") {
    return (
      <div className="mt-3 rounded-xl bg-zyrion-panel border border-zyrion-border/70 px-3.5 py-2 text-xs text-zyrion-muted">
        Agent prompt status: <span className="text-zyrion-text capitalize">{request.status}</span>
      </div>
    );
  }

  if (request.kind === "approval") {
    return (
      <div className="mt-3 rounded-2xl bg-zyrion-card border border-zyrion-primary/50 p-4 max-w-xl shadow-glow-purple">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-zyrion-accent shrink-0 mt-0.5" />
          <div className="flex-1">
            <div className="text-sm font-semibold text-zyrion-text">Approval Required</div>
            <p className="mt-1 text-xs text-zyrion-muted leading-relaxed">
              {request.prompt || "The agent is waiting for your approval to proceed."}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onSubmitAnswer(responseId, request.id, {
                    kind: "approval",
                    decision: "approve",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl zyrion-btn-primary px-3.5 py-1.5 text-xs font-medium hover:brightness-110 disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                Approve & Continue
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  onSubmitAnswer(responseId, request.id, {
                    kind: "approval",
                    decision: "reject",
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-zyrion-panel border border-zyrion-border hover:border-red-500/50 px-3.5 py-1.5 text-xs font-medium text-zyrion-muted hover:text-red-300 disabled:opacity-40"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const toggleOption = (qId: string, optId: string, multiple: boolean) => {
    setSelectedMap((prev) => {
      const current = prev[qId] ?? [];
      if (multiple) {
        return {
          ...prev,
          [qId]: current.includes(optId)
            ? current.filter((x) => x !== optId)
            : [...current, optId],
        };
      }
      return {
        ...prev,
        [qId]: [optId],
      };
    });
  };

  const handleSubmitQuestions = (e: React.FormEvent) => {
    e.preventDefault();
    const answers = request.questions.map((q) => ({
      question_id: q.id,
      selected_option_ids: selectedMap[q.id] ?? [],
      ...(textMap[q.id]?.trim() ? { text: textMap[q.id].trim() } : {}),
    }));
    onSubmitAnswer(responseId, request.id, {
      kind: "answers",
      answers,
    });
  };

  return (
    <form
      onSubmit={handleSubmitQuestions}
      className="mt-3 rounded-2xl bg-zyrion-card border border-zyrion-secondary/50 p-4 max-w-xl space-y-4"
    >
      <div className="flex items-start gap-2.5">
        <HelpCircle className="h-5 w-5 text-zyrion-secondary shrink-0 mt-0.5" />
        <div>
          <div className="text-sm font-semibold text-zyrion-text">Agent Needs Clarification</div>
          {request.prompt && (
            <p className="mt-0.5 text-xs text-zyrion-muted">{request.prompt}</p>
          )}
        </div>
      </div>

      {request.questions.map((q) => {
        const selected = selectedMap[q.id] ?? [];
        return (
          <div key={q.id} className="space-y-2">
            <div className="text-xs font-medium text-zyrion-text">{q.text}</div>
            {q.options.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {q.options.map((opt) => {
                  const isSelected = selected.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleOption(q.id, opt.id, q.multiple)}
                      className={`rounded-xl px-3 py-1.5 text-xs text-left border transition-colors ${
                        isSelected
                          ? "bg-zyrion-primary/20 border-zyrion-primary text-zyrion-text"
                          : "bg-zyrion-panel border-zyrion-border text-zyrion-muted hover:text-zyrion-text hover:border-zyrion-primary/50"
                      }`}
                    >
                      <div className="font-medium">{opt.label}</div>
                      {opt.description && (
                        <div className="text-[10px] opacity-75">{opt.description}</div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
            {q.allow_text && (
              <input
                type="text"
                disabled={disabled}
                value={textMap[q.id] ?? ""}
                onChange={(e) =>
                  setTextMap((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder="Type your answer..."
                className="w-full rounded-xl bg-zyrion-panel border border-zyrion-border px-3 py-2 text-xs text-zyrion-text placeholder-zyrion-muted/60 focus:border-zyrion-primary focus:outline-none"
              />
            )}
          </div>
        );
      })}

      <button
        type="submit"
        disabled={disabled}
        className="inline-flex items-center gap-1.5 rounded-xl zyrion-btn-primary px-4 py-2 text-xs font-medium hover:brightness-110 disabled:opacity-40"
      >
        Submit Answer
      </button>
    </form>
  );
};
