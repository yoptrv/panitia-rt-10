import { useMemo } from "react";
import MatchCard from "./MatchCard";
import {
  getChampion, getGroupStandings, isLombaFinished, isRoundComplete, pickGroupQualifiers,
} from "./utils/bracketOps";
import { formatLombaLabel } from "./utils/matchUtils";
import { Button, StatusBadge, EmptyState } from "@/components/ui/Primitives";
import { HiOutlineArrowRight } from "react-icons/hi";
import { FaTrophy } from "react-icons/fa";

export default function BracketView({
  active, pesertaMap,
  onSetWinner, onClearWinner, onSetPlacement, onClearPlacement,
  onDisqualify, onUndisqualify,
  onAdvanceRound, onExportPdf, advancing = false,
}) {
  const rounds = active?.rounds || [];
  const matches = active?.matches || {};
  const champion = useMemo(() => getChampion(rounds, matches), [rounds, matches]);
  const finished = useMemo(() => isLombaFinished(rounds, matches), [rounds, matches]);

  if (!rounds.length) {
    return (
      <div className="surface p-4">
        <EmptyState
          compact
          title="Belum ada bracket"
          description="Pilih peserta dan build manual di atas."
        />
      </div>
    );
  }

  return (
    <div className="surface p-3 sm:p-4">
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <h3 className="font-semibold text-ink-900">{active?.nama} — Bracket</h3>
        <StatusBadge tone="brand" size="sm">{formatLombaLabel(active)}</StatusBadge>
      </div>

      <div className="overflow-x-auto">
        <div className="flex gap-3 sm:gap-6 min-w-max pb-2">
          {rounds.map((round, rIdx) => {
            const isCurrent = active.currentRound === rIdx && !finished;
            const isFinalRound = round.isFinalMatch === true || round.isSingleWin === true;
            return (
              <div key={rIdx} className="min-w-[220px] sm:min-w-[260px] flex-shrink-0">
                <div className="flex items-center gap-1.5 mb-2 flex-wrap">
                  <span className="text-sm font-semibold text-ink-900">Round {rIdx + 1}</span>
                  {isFinalRound && <StatusBadge tone="warning" size="sm">Final</StatusBadge>}
                  {isCurrent && <StatusBadge tone="brand" size="sm">Current</StatusBadge>}
                </div>
                <div className="flex flex-col gap-2">
                  {(round.matchIds || []).map((mid, i) => (
                    <MatchCard
                      key={mid}
                      matchId={mid}
                      match={matches[mid]}
                      pesertaMap={pesertaMap}
                      isCurrentRound={isCurrent}
                      isFinalMatch={isFinalRound}
                      editable={false}
                      index={i}
                      onSetWinner={onSetWinner}
                      onClearWinner={onClearWinner}
                      onSetPlacement={onSetPlacement}
                      onClearPlacement={onClearPlacement}
                      onDisqualify={onDisqualify}
                      onUndisqualify={onUndisqualify}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-3 sm:mt-4 pt-3 border-t border-ink-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        {finished ? (
          <>
            <div className="text-emerald-700 font-semibold text-sm sm:text-base flex items-center gap-2 flex-wrap">
              <FaTrophy size={18} />
              {champion?.isPlacements ? (
                <div className="flex flex-col gap-0.5">
                  {Object.entries(champion.placements || {})
                    .filter(([, ids]) => Array.isArray(ids) && ids.length > 0)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([place, ids]) => (
                      <span key={place}>
                        {place === "1" ? "🥇" : place === "2" ? "🥈" : "🥉"} {ids.length ? ids.map((id) => pesertaMap.get(id)?.nama || id).join(" & ") : "—"}
                      </span>
                    ))}
                </div>
              ) : (
                <span>Juara: {champion?.members?.length ? champion.members.map((id) => pesertaMap.get(id)?.nama || id).join(" & ") : "—"}</span>
              )}
            </div>
            <Button variant="secondary" onClick={onExportPdf}>Export PDF</Button>
          </>
        ) : (
          <AdvanceRoundButton
            rounds={rounds}
            matches={matches}
            currentRound={active.currentRound || 0}
            advancing={advancing}
            onAdvance={onAdvanceRound}
          />
        )}
      </div>
    </div>
  );
}

function AdvanceRoundButton({ rounds, matches, currentRound, advancing, onAdvance }) {
  const currentRoundData = rounds[currentRound];
  const complete = isRoundComplete(currentRoundData, matches);
  const isGroupStage = currentRoundData?.isGroupStage === true;
  const advancePerGroup = currentRoundData?.advancePerGroup || 1;
  const qualifiers = isGroupStage
    ? pickGroupQualifiers(currentRoundData, matches, advancePerGroup)
    : [];

  return (
    <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
      <span className={`text-xs ${complete ? "text-emerald-700" : "text-amber-700"}`}>
        {complete
          ? isGroupStage
            ? `Group stage selesai — ${qualifiers.length} lolos`
            : "Semua match sudah ada pemenang"
          : "Masih ada match tanpa pemenang"}
      </span>
      <Button
        variant="primary"
        size="md"
        onClick={onAdvance}
        disabled={!complete || advancing}
        loading={advancing}
        rightIcon={!advancing && <HiOutlineArrowRight size={14} />}
      >
        {isGroupStage ? `Lanjut ke Gugur (${qualifiers.length})` : "Lanjut ke Round Berikutnya"}
      </Button>
    </div>
  );
}
