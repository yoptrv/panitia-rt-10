import { useDroppable } from "@dnd-kit/core";
import { FaTrashAlt, FaTimes, FaBan } from "react-icons/fa";
import { hasWinner } from "./utils/matchUtils";
import { isSideDisqualified } from "./utils/bracketOps";

/**
 * MatchCard — single match container with sides.
 * Visual states: editable (builder), resolved (winner picked), running (current), final (placements).
 */
export default function MatchCard({
  matchId,
  match,
  pesertaMap,
  isCurrentRound = false,
  editable = false,
  isFinalMatch = false,
  onAddPeserta,
  onRemovePeserta,
  onAddSide,
  onRemoveSide,
  onDeleteMatch,
  onSetWinner,
  onClearWinner,
  onSetPlacement,
  onClearPlacement,
  onDisqualify,
  onUndisqualify,
  index = 0,
}) {
  if (!match) return null;
  const sides = match.sides || [];
  const isResolved = hasWinner(match);
  const dqCount = Array.isArray(match.disqualified) ? match.disqualified.length : 0;
  const filledSideCount = sides.filter((side) => (side.members || []).length > 0).length;
  const idleTones = [
    { outer: "bg-sky-50/80 border-sky-200", strip: "bg-sky-300" },
    { outer: "bg-violet-50/80 border-violet-200", strip: "bg-violet-300" },
    { outer: "bg-amber-50/80 border-amber-200", strip: "bg-amber-300" },
    { outer: "bg-cyan-50/80 border-cyan-200", strip: "bg-cyan-300" },
    { outer: "bg-indigo-50/80 border-indigo-200", strip: "bg-indigo-300" },
    { outer: "bg-slate-50/80 border-slate-200", strip: "bg-slate-300" },
  ];
  const idleTone = idleTones[index % idleTones.length];

  return (
    <div
      className={`surface relative overflow-hidden p-2.5 sm:p-3 border ${
        isResolved
          ? "ring-1 ring-brand-200 bg-white"
          : `${idleTone.outer}`
      }`}
    >
      {!isResolved && (
        <div className={`absolute left-0 top-0 h-full w-1 ${idleTone.strip}`} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-2 flex-wrap gap-1 pl-1">
        <span className="text-[11px] font-semibold text-ink-700 inline-flex items-center gap-1.5">
          Match {index + 1}
          {match.groupId && (
            <span className="bg-violet-100 text-violet-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
              Group {match.groupId}
            </span>
          )}
          {dqCount > 0 && (
            <span className="bg-accent-100 text-accent-800 px-1.5 py-0.5 rounded text-[10px] font-semibold">
              🚫 {dqCount} DQ
            </span>
          )}
        </span>
        {editable && onDeleteMatch && (
          <button
            onClick={() => onDeleteMatch(matchId)}
            className="text-[11px] inline-flex items-center gap-1 text-accent-600 hover:text-accent-800 px-1.5 py-0.5 rounded hover:bg-accent-50"
            title="Hapus match"
          >
            <FaTrashAlt size={10} /> Hapus
          </button>
        )}
      </div>

      {/* Sides */}
      <div className="flex flex-col gap-1.5 pl-1">
        {sides.map((side, sideIdx) => {
          const isWinner = match.winner === sideIdx;
          const isDQ = isSideDisqualified(match, sideIdx);
          const placementMap = match.placements || {};
          const sidePlacement = Object.keys(placementMap).find(
            (k) => placementMap[k] === sideIdx
          );
          return (
            <SideSlot
              key={sideIdx}
              side={side}
              sideIdx={sideIdx}
              matchId={matchId}
              pesertaMap={pesertaMap}
              editable={editable}
              isWinner={isWinner}
              isDQ={isDQ}
              isCurrentRound={isCurrentRound}
              isResolved={isResolved}
              isFinalMatch={isFinalMatch}
              placementSlots={filledSideCount}
              placement={sidePlacement ? Number(sidePlacement) : null}
              onAddPeserta={(pid) => onAddPeserta?.(matchId, sideIdx, pid)}
              onRemovePeserta={(pid) => onRemovePeserta?.(matchId, sideIdx, pid)}
              onRemoveSide={() => onRemoveSide?.(matchId, sideIdx)}
              onSetWinner={() => onSetWinner?.(matchId, sideIdx)}
              onClearWinner={() => onClearWinner?.(matchId)}
              onSetPlacement={(place) => onSetPlacement?.(matchId, place, sideIdx)}
              onClearPlacement={(place) => onClearPlacement?.(matchId, place)}
              onDisqualify={() => onDisqualify?.(matchId, sideIdx)}
              onUndisqualify={() => onUndisqualify?.(matchId, sideIdx)}
              canRemoveSide={sides.length > 1}
            />
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-2 flex items-center gap-2 flex-wrap pl-1">
        {editable && onAddSide && (
          <button
            onClick={() => onAddSide(matchId)}
            className="text-[11px] sm:text-xs text-brand-700 hover:text-brand-900 px-2 py-1 rounded border border-ink-200 bg-white hover:bg-ink-50"
            title="Tambah team baru (mis. untuk 1v1v1)"
          >
            + Tambah Team
          </button>
        )}
        {!editable && isResolved && isCurrentRound && onClearWinner && (
          <button
            onClick={() => onClearWinner(matchId)}
            className="text-[11px] sm:text-xs text-ink-600 hover:text-ink-800 px-2 py-1 rounded border border-ink-200 bg-white hover:bg-ink-50"
          >
            Batal pilih juara
          </button>
        )}
      </div>
    </div>
  );
}

function SideSlot({
  side, sideIdx, matchId, pesertaMap, editable, isWinner, isDQ,
  isCurrentRound, isResolved, isFinalMatch = false, placement = null, placementSlots = 3,
  onAddPeserta, onRemovePeserta, onRemoveSide, onSetWinner, onClearWinner,
  onSetPlacement, onClearPlacement, onDisqualify, onUndisqualify, canRemoveSide,
}) {
  const members = side.members || [];
  const label = `Team ${sideIdx + 1}`;

  const usePlacements = isFinalMatch && !editable;
  const canPickWinner = !editable && isCurrentRound && !isResolved && !isDQ;
  const canUnpickWinner = !editable && isWinner;
  const canPickPlacement = usePlacements && isCurrentRound && members.length > 0;
  const canDisqualify = !editable && isCurrentRound && !isResolved && !isDQ && !isWinner && members.length > 0;
  const canUndisqualify = !editable && isDQ && !isWinner && isCurrentRound;

  const placementRing = (() => {
    if (!placement) return "";
    if (placement === 1) return "ring-2 ring-amber-400 border-amber-500";
    if (placement === 2) return "ring-2 ring-ink-300 border-ink-400";
    if (placement === 3) return "ring-2 ring-orange-500 border-orange-600";
    return "";
  })();

  const droppableId = `${matchId}::side::${sideIdx}`;
  const { setNodeRef, isOver } = useDroppable({
    id: droppableId, disabled: !editable,
  });

  return (
    <div
      ref={setNodeRef}
      className={`relative rounded-lg border transition-colors duration-150 ${
        isDQ
          ? "border-accent-300 bg-accent-50"
          : isWinner
          ? "border-emerald-500 bg-emerald-100"
          : members.length
          ? isOver
            ? "border-brand-500 bg-brand-50 ring-2 ring-brand-200"
            : "border-ink-200 bg-white"
          : isOver
          ? "border-dashed border-brand-500 bg-brand-50 ring-2 ring-brand-200"
          : "border-dashed border-ink-200 bg-ink-50"
      } ${placementRing}`}
    >
      <div className="flex items-center justify-between px-2 pt-1.5">
        <span
          className={`text-[10px] sm:text-xs font-semibold ${
            isDQ ? "text-accent-700" : isWinner ? "text-emerald-800" : "text-sky-600"
          }`}
        >
          {label} {isWinner && "🏆"} {isDQ && "🚫"}{" "}
          {placement === 1 && "🥇"}
          {placement === 2 && "🥈"}
          {placement === 3 && "🥉"}
        </span>
        {editable && canRemoveSide && (
          <button
            onClick={onRemoveSide}
            className="text-[10px] text-accent-500 hover:text-accent-700 grid h-5 w-5 place-items-center rounded hover:bg-accent-50"
            title="Hapus Team ini"
          >
            <FaTimes size={9} />
          </button>
        )}
      </div>

      <div className="px-2 pb-2 pt-1">
        {members.length === 0 ? (
          <div className={`text-[11px] sm:text-xs italic py-1 ${isOver ? "text-brand-700 font-semibold" : "text-ink-400"}`}>
            {isOver ? "Drop di sini" : "Kosong"}
          </div>
        ) : (
          <ul className="space-y-0.5">
            {members.map((pid) => {
              const p = pesertaMap.get(pid);
              const name = p?.nama || `(terhapus: ${pid})`;
              return (
                <li
                  key={pid}
                  className={`flex items-center justify-between gap-1 text-[12px] sm:text-sm ${
                    isDQ ? "line-through text-ink-400" : ""
                  }`}
                >
                  <span className="truncate">
                    {name}{" "}
                    {p?.kelas != null && (
                      <span className="text-ink-500 text-[10px]">({p.kelas})</span>
                    )}
                  </span>
                  {editable && (
                    <button
                      onClick={() => onRemovePeserta(pid)}
                      className="text-accent-500 hover:text-accent-700 text-[10px] grid h-5 w-5 place-items-center rounded hover:bg-accent-50"
                      title="Keluarkan"
                    >
                      <FaTimes size={9} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {(canPickWinner || canUnpickWinner || canPickPlacement || canDisqualify || canUndisqualify) &&
        members.length > 0 && (
        <div className="px-2 pb-2 flex flex-col gap-1">
          {canPickPlacement && (
            <>
              {placementSlots >= 1 && <PlacementButton place={1} placement={placement} onClick={() => onSetPlacement?.(1)} label="Juara 1" />}
              {placementSlots >= 2 && <PlacementButton place={2} placement={placement} onClick={() => onSetPlacement?.(2)} label="Juara 2" />}
              {placementSlots >= 3 && <PlacementButton place={3} placement={placement} onClick={() => onSetPlacement?.(3)} label="Juara 3" />}
            </>
          )}
          {canPickWinner && !canPickPlacement && (
            <button
              onClick={onSetWinner}
              className="w-full bg-amber-100 hover:bg-amber-200 text-amber-900 text-[11px] sm:text-xs font-semibold py-1 rounded transition-colors"
            >
              Menang
            </button>
          )}
          {canUnpickWinner && (
            <button
              onClick={onClearWinner}
              className="w-full bg-emerald-600 text-white text-[11px] sm:text-xs font-semibold py-1 rounded"
            >
              Pemenang
            </button>
          )}
          {canDisqualify && (
            <button
              onClick={onDisqualify}
              className="w-full bg-accent-50 hover:bg-accent-100 text-accent-800 text-[11px] sm:text-xs font-semibold py-1 rounded border border-accent-200 inline-flex items-center justify-center gap-1"
              title="Diskualifikasi side ini dari match"
            >
              <FaBan size={10} /> Diskualifikasi
            </button>
          )}
          {canUndisqualify && (
            <button
              onClick={onUndisqualify}
              className="w-full bg-ink-100 hover:bg-ink-200 text-ink-700 text-[11px] sm:text-xs font-semibold py-1 rounded border border-ink-200 inline-flex items-center justify-center gap-1"
            >
              <FaBan size={10} /> Batalkan DQ
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PlacementButton({ place, placement, onClick, label }) {
  const tone = {
    1: placement === 1 ? "bg-amber-400 text-amber-900" : "bg-amber-50 hover:bg-amber-100 text-amber-900",
    2: placement === 2 ? "bg-ink-400 text-white" : "bg-ink-50 hover:bg-ink-100 text-ink-800",
    3: placement === 3 ? "bg-orange-500 text-white" : "bg-orange-50 hover:bg-orange-100 text-orange-900",
  }[place];
  const medal = { 1: "🥇", 2: "🥈", 3: "🥉" }[place];
  return (
    <button
      onClick={onClick}
      className={`w-full ${tone} text-[11px] sm:text-xs font-semibold py-1 rounded transition-colors`}
    >
      {medal} {label}
    </button>
  );
}
