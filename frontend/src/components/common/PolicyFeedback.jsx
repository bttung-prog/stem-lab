"use client";

import { useState } from "react";
import { ThumbsDownIcon, ThumbsUpIcon } from "@/components/icons/UiIcons";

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
            <ThumbsUpIcon className="h-4 w-4" strokeWidth={1.8} />
            <span>Có</span>
          </button>

          <button
            type="button"
            onClick={() => setVote("down")}
            aria-label="Chưa hữu ích"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-sm font-medium text-text-secondary transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-text-primary"
          >
            <ThumbsDownIcon className="h-4 w-4" strokeWidth={1.8} />
            <span>Chưa</span>
          </button>
        </div>
      )}
    </div>
  );
}
