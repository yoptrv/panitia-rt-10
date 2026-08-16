import { useMemo, useState } from "react";
import {
  DndContext, DragOverlay, PointerSensor, KeyboardSensor,
  useSensor, useSensors, useDraggable, closestCenter,
} from "@dnd-kit/core";
import { FaDice, FaGripVertical } from "react-icons/fa";
import { HiOutlinePlus, HiOutlineLightBulb } from "react-icons/hi";
import MatchCard from "./MatchCard";
import RandomPicker from "./RandomPicker";
import {
  addPesertaToSide, addSideToMatch, createEmptyMatch, deleteMatch,
  findNextSlot, getAssignedPeserta, removePesertaFromSide,
  removeSideFromMatch, validateBracket,
} from "./utils/bracketOps";
import { formatLombaLabel } from "./utils/matchUtils";
import { Button, EmptyState, StatusBadge } from "@/components/ui/Primitives";

export default function MatchBuilder({
  pesertaList, initialMatches = {}, onSave, onCancel, saving = false, lombaType = "tim",
}) {
  const [matches, setMatches] = useState(() => {
    if (Object.keys(initialMatches || {}).length > 0) return initialMatches;
    const first = createEmptyMatch(2);
    return { [first.id]: first };
  });

  const [showRandomPicker, setShowRandomPicker] = useState(false);
  const [activeDragId, setActiveDragId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor)
  );

  const pesertaMap = useMemo(() => {
    const m = new Map();
    pesertaList.forEach((p) => m.set(p.id, p));
    return m;
  }, [pesertaList]);

  const assigned = useMemo(() => getAssignedPeserta(matches), [matches]);
  const unassigned = useMemo(
    () => pesertaList.filter((p) => !assigned.has(p.id)),
    [pesertaList, assigned]
  );

  const matchList = useMemo(
    () => Object.values(matches).sort((a, b) => a.id.localeCompare(b.id)),
    [matches]
  );

  const validation = useMemo(
    () => validateBracket(matches, lombaType), [matches, lombaType]
  );

  const parseSlotId = (id) => {
    if (typeof id !== "string") return null;
    const parts = id.split("::");
    if (parts.length !== 3 || parts[1] !== "side") return null;
    return { matchId: parts[0], sideIdx: Number(parts[2]) };
  };

  const handleDragStart = (event) => setActiveDragId(event.active.id);
  const handleDragEnd = (event) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;
    const slot = parseSlotId(over.id);
    if (!slot || Number.isNaN(slot.sideIdx)) return;
    handleAddPesertaToSide(slot.matchId, slot.sideIdx, active.id);
  };

  const handleAddMatch = () => {
    const m = createEmptyMatch(2);
    setMatches((prev) => ({ ...prev, [m.id]: m }));
  };
  const handleDeleteMatch = (matchId) => {
    setMatches((prev) => deleteMatch(prev, matchId));
  };
  const handleAddSide = (matchId) => setMatches((prev) => addSideToMatch(prev, matchId));
  const handleRemoveSide = (matchId, sideIdx) => {
    setMatches((prev) => removeSideFromMatch(prev, matchId, sideIdx));
  };
  const handleAddPesertaToSide = (matchId, sideIdx, pesertaId) => {
    setMatches((prev) => {
      const { matches: next } = addPesertaToSide(prev, matchId, sideIdx, pesertaId);
      return next;
    });
  };
  const handleRemovePeserta = (matchId, sideIdx, pesertaId) => {
    setMatches((prev) => removePesertaFromSide(prev, matchId, sideIdx, pesertaId));
  };
  const handleClickPesertaChip = (pesertaId) => {
    setMatches((prev) => {
      const slot = findNextSlot(prev);
      if (!slot) return prev;
      const { matches: next } = addPesertaToSide(prev, slot.matchId, slot.sideIdx, pesertaId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!validation.valid) return;
    await onSave(matches);
  };

  const activePeserta = activeDragId ? pesertaMap.get(activeDragId) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <StatusBadge tone="brand" size="lg">{formatLombaLabel({ type: lombaType })}</StatusBadge>
        <p className="text-xs text-ink-500">Drag chip ke side, atau klik untuk taruh otomatis.</p>
      </div>

      {/* Helper blurb */}
      <div className="surface-muted p-3 sm:p-4 text-xs sm:text-sm text-ink-700 flex gap-2.5">
        <HiOutlineLightBulb size={18} className="text-brand-700 shrink-0 mt-0.5" />
        <ol className="list-decimal list-inside space-y-0.5">
          <li>Tambah <b>Match</b> sesuai jumlah match yang direncanakan.</li>
          <li>Tambah <b>Side</b> per match (1v1 = 2 side, 1v1v1 = 3 side, dst).</li>
          <li><b>Drag &amp; drop</b> chip peserta ke side, atau <b>klik</b> untuk auto.</li>
          <li>Klik <b>×</b> di nama peserta (dalam side) untuk keluarkan.</li>
        </ol>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
          {/* Kiri: Peserta belum di-assign */}
          <div className="lg:col-span-1 surface p-3">
            <div className="flex items-center justify-between mb-2.5 flex-wrap gap-1.5">
              <h3 className="font-semibold text-ink-900 text-sm">Peserta Belum Assign</h3>
              <StatusBadge tone="brand" size="sm">
                {unassigned.length} / {pesertaList.length}
              </StatusBadge>
            </div>

            {pesertaList.length >= 2 && (
              <Button
                variant="warning"
                size="sm"
                className="w-full mb-2.5"
                onClick={() => setShowRandomPicker(true)}
                leftIcon={<FaDice />}
              >
                Generate Acak Tambahan
              </Button>
            )}

            {unassigned.length === 0 ? (
              <EmptyState compact title="Semua peserta sudah di bracket" />
            ) : (
              <ul className="flex flex-wrap gap-1.5 max-h-96 overflow-y-auto">
                {unassigned.map((p) => (
                  <DraggablePesertaChip
                    key={p.id}
                    peserta={p}
                    onClick={() => handleClickPesertaChip(p.id)}
                  />
                ))}
              </ul>
            )}

            {assigned.size > 0 && (
              <div className="mt-4 pt-3 border-t border-ink-100">
                <h4 className="text-[11px] font-semibold text-ink-600 mb-1.5 uppercase tracking-wider">
                  Sudah di bracket ({assigned.size})
                </h4>
                <ul className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {pesertaList.filter((p) => assigned.has(p.id)).map((p) => (
                    <li
                      key={p.id}
                      className="text-[11px] sm:text-xs bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200"
                    >
                      {p.nama}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Kanan: daftar match */}
          <div className="lg:col-span-2 surface p-3">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-ink-900 text-sm">Bracket ({matchList.length} match)</h3>
              <Button
                variant="primary"
                size="sm"
                onClick={handleAddMatch}
                leftIcon={<HiOutlinePlus size={14} />}
              >
                Tambah Match
              </Button>
            </div>

            {matchList.length === 0 ? (
              <EmptyState
                compact
                title="Belum ada match"
                description="Klik Tambah Match di atas untuk mulai."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                {matchList.map((m, idx) => (
                  <MatchCard
                    key={m.id}
                    matchId={m.id}
                    match={m}
                    pesertaMap={pesertaMap}
                    editable
                    index={idx}
                    onAddPeserta={handleAddPesertaToSide}
                    onRemovePeserta={handleRemovePeserta}
                    onAddSide={handleAddSide}
                    onRemoveSide={handleRemoveSide}
                    onDeleteMatch={handleDeleteMatch}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <DragOverlay>
          {activePeserta ? (
            <div className="text-[11px] sm:text-xs bg-brand-700 text-white px-2 py-1 rounded-full border border-brand-800 shadow-pop">
              {activePeserta.nama}{" "}
              <span className="opacity-80">({activePeserta.kelas})</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-3 border-t border-ink-100">
        <div className="text-sm">
          {validation.valid ? (
            <span className="text-emerald-700 font-medium">Bracket valid, siap dimulai.</span>
          ) : (
            <span className="text-amber-700 font-medium">{validation.error}</span>
          )}
        </div>
        <div className="flex gap-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={saving}>
              Batal
            </Button>
          )}
          <Button
            variant="success"
            onClick={handleSave}
            disabled={saving || !validation.valid}
            loading={saving}
          >
            Simpan & Mulai Lomba
          </Button>
        </div>
      </div>

      <RandomPicker
        open={showRandomPicker}
        pool={pesertaList}
        excludeIds={Array.from(assigned)}
        onClose={() => setShowRandomPicker(false)}
        onConfirm={(pickedIds) => {
          setMatches((prev) => {
            let next = prev;
            for (const pid of pickedIds) {
              const slot = findNextSlot(next);
              if (!slot) break;
              const result = addPesertaToSide(next, slot.matchId, slot.sideIdx, pid);
              next = result.matches;
            }
            return next;
          });
          setShowRandomPicker(false);
        }}
      />
    </div>
  );
}

function DraggablePesertaChip({ peserta, onClick }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: peserta.id,
  });
  return (
    <li>
      <div
        ref={setNodeRef}
        className={`inline-flex items-center text-[11px] sm:text-xs bg-brand-50 hover:bg-brand-100 text-brand-800 rounded-full border border-brand-200 transition-colors ${
          isDragging ? "opacity-40 scale-95" : ""
        }`}
        title="Drag ke side atau klik untuk assign otomatis"
      >
        <button
          {...listeners}
          {...attributes}
          className="pl-1.5 pr-1 py-1 cursor-grab active:cursor-grabbing text-brand-600/70 hover:text-brand-900"
          aria-label={`Drag ${peserta.nama}`}
        >
          <FaGripVertical size={9} />
        </button>
        <button onClick={onClick} className="pl-0 pr-2 py-1">
          {peserta.nama} <span className="opacity-60">({peserta.kelas})</span>
        </button>
      </div>
    </li>
  );
}
