import React, { useState } from 'react';
import { Trophy, RotateCcw } from 'lucide-react';
import type { RankingEntry } from '../utils/storage';

interface RankingBoardProps {
  rankings: RankingEntry[];
  bestScore: number;
  currentNickname: string;
  isPlaying: boolean;
  onResetRecords: () => void;
}

const RANK_STYLES: Record<number, { label: string; accent: string }> = {
  0: { label: '1위', accent: 'text-[#B45309]' },
  1: { label: '2위', accent: 'text-[#57534E]' },
  2: { label: '3위', accent: 'text-[#9A3412]' },
};

export const RankingBoard: React.FC<RankingBoardProps> = ({
  rankings,
  bestScore,
  currentNickname,
  isPlaying,
  onResetRecords,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const trimmedNickname = currentNickname.trim();
  const hasAnyRecord = rankings.length > 0 || bestScore > 0;

  const handleConfirmReset = () => {
    onResetRecords();
    setConfirmReset(false);
  };

  return (
    <aside className="flex h-full flex-col justify-between rounded-2xl border border-[#DFD5C0] bg-[#FFFDF8] p-5 shadow-[0_6px_20px_rgba(74,55,34,0.06)] sm:p-6">
      <div>
        <div className="flex items-baseline justify-between border-b border-[#EFE7D6] pb-3.5">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-[#2C241B]">
              명예의 전당
            </h2>
          </div>
          <span className="text-xs font-medium text-[#7A6D5D]">
            상위 3명 · 브라우저 저장
          </span>
        </div>

        {rankings.length === 0 ? (
          <div className="my-6 rounded-xl border border-dashed border-[#DFD5C0] bg-[#FAF6EC]/70 px-4 py-8 text-center">
            <p className="text-sm font-medium text-[#5E5244]">
              아직 등록된 랭킹이 없습니다.
            </p>
            <p className="mt-1 text-xs text-[#8A7C6A]">
              닉네임을 입력하고 첫 번째 Top 3 기록을 세워보세요.
            </p>
          </div>
        ) : (
          <ol className="mt-4 divide-y divide-[#F0E8D8]">
            {rankings.map((entry, idx) => {
              const rankMeta = RANK_STYLES[idx] ?? {
                label: `${idx + 1}위`,
                accent: 'text-[#5E5244]',
              };
              const isCurrentPlayer =
                trimmedNickname.length > 0 && entry.nickname === trimmedNickname;

              return (
                <li
                  key={entry.nickname}
                  className={`flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-2 ${
                    isCurrentPlayer ? 'bg-[#F4F8EC]/80 -mx-2 px-2 rounded-lg' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`w-8 shrink-0 text-sm font-bold tabular-nums ${rankMeta.accent}`}
                    >
                      {rankMeta.label}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#2C241B]">
                        {entry.nickname}
                      </p>
                      {isCurrentPlayer && (
                        <p className="text-xs font-medium text-[#2D7A4F]">
                          현재 도전자
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="shrink-0 text-base font-bold text-[#2C241B] tabular-nums">
                    {entry.score}점
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="mt-5 border-t border-[#EFE7D6] pt-4">
        <div className="space-y-1.5 text-xs leading-relaxed text-[#6F6354]">
          <p className="font-semibold text-[#4A3F33]">게임 규칙</p>
          <p>30초 제한 · 0.8초마다 9개 구멍 중 무작위 출현</p>
          <p>기존 최고점수보다 높을 때만 최고점수 갱신</p>
          <p>닉네임별 최고 점수 1개만 유지 · 4등 이하는 자동 삭제</p>
        </div>

        {hasAnyRecord && !isPlaying && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#F4EDE0] pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#7A6D5D] transition-colors hover:bg-[#F3ECE0] hover:text-[#2C241B] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                기록 초기화
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#8C3B2B]">
                  모든 저장 기록을 지울까요?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="rounded-md bg-[#DC2626] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap shrink-0"
                >
                  확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-[#DFD5C0] bg-white px-2.5 py-1 text-xs font-medium text-[#5E5244] transition-colors hover:bg-[#FAF6EC] whitespace-nowrap shrink-0"
                >
                  취소
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
