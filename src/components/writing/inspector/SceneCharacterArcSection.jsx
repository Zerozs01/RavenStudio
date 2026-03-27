import React from "react";
import { Flame, HeartPulse, Shield, Sparkles, Users } from "lucide-react";
import { useDocumentStore } from "../../../stores";
import {
  createDefaultSceneCharacterArcBeat,
  normalizeSceneCharacterArcBeats,
} from "../../../utils/sceneMetadata";

const EMPTY_PROJECT_CHARACTERS = [];

const CHECK_ITEMS = [
  {
    key: "needPressure",
    label: "Need Pressure",
    icon: Shield,
    activeClass:
      "border-violet-400/30 bg-violet-500/16 text-violet-100 shadow-[0_10px_24px_rgba(139,92,246,0.12)]",
  },
  {
    key: "lieExposed",
    label: "Lie Exposed",
    icon: Flame,
    activeClass:
      "border-blue-400/30 bg-blue-500/16 text-blue-100 shadow-[0_10px_24px_rgba(59,130,246,0.12)]",
  },
  {
    key: "truthHint",
    label: "Truth Hint",
    icon: Sparkles,
    activeClass:
      "border-amber-400/30 bg-amber-500/16 text-amber-100 shadow-[0_10px_24px_rgba(245,158,11,0.12)]",
  },
  {
    key: "somaticCue",
    label: "Somatic Cue",
    icon: HeartPulse,
    activeClass:
      "border-fuchsia-400/30 bg-fuchsia-500/16 text-fuchsia-100 shadow-[0_10px_24px_rgba(162,28,175,0.12)]",
  },
];

const hintClass = "text-[10px] leading-relaxed text-gray-500";

const SceneCharacterArcSection = ({
  selectedScene,
  scene,
  chapter,
  updateSceneMetadata,
}) => {
  const projectCharacters = useDocumentStore(
    (state) => state.currentDoc?.characters ?? EMPTY_PROJECT_CHARACTERS,
  );

  if (!selectedScene || !scene) {
    return (
      <div className="text-center py-8 text-gray-600">
        <Users size={32} className="mx-auto mb-3 opacity-30" />
        <p className="text-[10px]">Select a scene from the Binder</p>
      </div>
    );
  }

  const chapterCharacterIds = Array.isArray(chapter?.characters)
    ? chapter.characters
    : [];
  const sceneCharacterArcBeats = normalizeSceneCharacterArcBeats(
    scene?.characterArcBeats,
  );
  const chapterCast = chapterCharacterIds
    .map((characterId) =>
      projectCharacters.find(
        (character) => character?.id === characterId && !character?.isTrashed,
      ),
    )
    .filter(Boolean);

  const patchCharacterArc = (characterId, patch) => {
    const currentEntry =
      sceneCharacterArcBeats[characterId] || createDefaultSceneCharacterArcBeat();
    const nextEntry = {
      ...currentEntry,
      ...(patch || {}),
    };

    const shouldRemove =
      !nextEntry.needPressure &&
      !nextEntry.lieExposed &&
      !nextEntry.truthHint &&
      !nextEntry.somaticCue &&
      !String(nextEntry.note || "").trim();

    updateSceneMetadata(selectedScene.chapterIdx, selectedScene.sceneIdx, {
      characterArcBeats: {
        [characterId]: shouldRemove ? null : nextEntry,
      },
    });
  };

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <Users size={12} className="text-violet-300" />
        <h4 className="text-[9px] font-black text-gray-500 uppercase tracking-widest">
          Character Arc Check
        </h4>
      </div>

      {chapterCharacterIds.length === 0 ? (
        <div className="rounded-2xl border border-[#232631] bg-[linear-gradient(180deg,rgba(14,15,19,0.96),rgba(9,10,13,0.96))] px-4 py-4">
          <p className={hintClass}>
            ยังไม่มี cast ใน chapter นี้. ใช้ `Pin Relationships` ที่ binder ก่อน
            แล้ว checklist จะอิง Need / Core Lie / Core Truth ของตัวละครชุดนั้น
          </p>
        </div>
      ) : chapterCast.length === 0 ? (
        <div className="rounded-2xl border border-[#232631] bg-[linear-gradient(180deg,rgba(14,15,19,0.96),rgba(9,10,13,0.96))] px-4 py-4">
          <p className={hintClass}>
            chapter นี้มี id ตัวละครที่ผูกไว้ แต่ยังหา profile ที่ใช้งานได้ไม่เจอในโปรเจกต์
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {chapterCast.map((character) => {
            const arcEntry =
              sceneCharacterArcBeats[character.id] ||
              createDefaultSceneCharacterArcBeat();

            return (
              <div
                key={character.id}
                className="rounded-[1.35rem] border border-[#232631] bg-[linear-gradient(180deg,rgba(14,15,19,0.98),rgba(9,10,13,0.98))] px-3 py-3 shadow-[0_18px_34px_rgba(0,0,0,0.14)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-black text-white">
                      {character.name || "Untitled Character"}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-gray-500">
                      {character.role || character.aliases || "No role set"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid gap-2">
                  <div className="rounded-xl bg-white/[0.02] px-3 py-2">
                    <p className="text-[9px] font-black uppercase tracking-[0.16em] text-violet-300/80">
                      Need
                    </p>
                    <p className={hintClass}>
                      {character.need || "No need set yet"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.02] px-3 py-2">
                    <p className="text-[9px] font-black uppercase tracking-[0.16em] text-blue-300/80">
                      Core Lie
                    </p>
                    <p className={hintClass}>
                      {character.coreLie || "No core lie set yet"}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.02] px-3 py-2">
                    <p className="text-[9px] font-black uppercase tracking-[0.16em] text-amber-300/80">
                      Core Truth
                    </p>
                    <p className={hintClass}>
                      {character.coreTruth || "No core truth set yet"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {CHECK_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = arcEntry[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          patchCharacterArc(character.id, {
                            [item.key]: !active,
                          })
                        }
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                          active
                            ? item.activeClass
                            : "border-[#2a2d36] bg-white/[0.02] text-gray-400 hover:border-[#3a3f4d] hover:text-white"
                        }`}
                      >
                        <Icon size={12} />
                        <span className="text-[10px] font-black uppercase tracking-[0.12em]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-3">
                  <label className="mb-2 block text-[9px] font-black uppercase tracking-[0.16em] text-gray-500">
                    Scene Note
                  </label>
                  <textarea
                    value={arcEntry.note || ""}
                    onChange={(event) =>
                      patchCharacterArc(character.id, {
                        note: event.target.value,
                      })
                    }
                    placeholder="ฉากนี้บีบ Need, ทำให้ Lie ร้าว, หรือทิ้งสัญญาณทางกายอะไรไว้?"
                    className="min-h-[74px] w-full resize-none rounded-xl border border-[#2a2d36] bg-[#0c0d11] px-3 py-2 text-[10px] text-gray-200 outline-none transition-colors placeholder:text-gray-700 focus:border-[#4a5060]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SceneCharacterArcSection;
