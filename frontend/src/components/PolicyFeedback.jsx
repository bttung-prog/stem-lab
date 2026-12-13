"use client";

import { useState } from "react";

export default function PolicyFeedback() {
  const [vote, setVote] = useState(null);

  return (
    <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 sm:flex-row">
      <p className="text-sm font-medium text-text-secondary">
        Bạn thấy bài viết này hữu ích không?
      </p>

      {vote ? (
        <p className="text-sm font-medium text-primary">
          Cảm ơn bạn đã gửi phản hồi cho STEM Lab!
        </p>
      ) : (
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setVote("up")}
            aria-label="Hữu ích"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-primary hover:bg-secondary-light hover:text-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M7 10v12" />
              <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
            </svg>
            <span>Có</span>
          </button>

          <button
            type="button"
            onClick={() => setVote("down")}
            aria-label="Chưa hữu ích"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-text-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M17 14V2" />
              <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
            </svg>
            <span>Chưa</span>
          </button>
        </div>
      )}
    </div>
  );
}
