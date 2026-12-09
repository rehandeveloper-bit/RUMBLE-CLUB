import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Coins,
  Crown,
  Lock,
  Sparkles,
  Tag,
  Trophy,
  X,
} from 'lucide-react';
import {
  ACCESSORIES,
  CELEBRATIONS,
  COSTUMES,
  FACE_DESIGNS,
  PLAYABLE_CHARACTERS,
  SKINS,
  VICTORY_POSES,
  getAllPurchasableCatalog,
  getCharacterById,
  getDailyShopCatalog,
  getSkinById,
} from '../game-state/gameData';
import { isItemOwned } from '../game-state/storage';
import type {
  CharacterAnimState,
  CosmeticCategory,
  DailyShopCatalog,
  GameSettings,
  LeaderboardEntry,
  PlayerProfile,
  QualityLevel,
} from '../game-state/types';
import { CharacterPreview3D } from './CharacterPreview3D';
import { soundEngine } from '../audio/soundEngine';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
  maxWidthClass?: string;
}

const ModalShell: React.FC<ModalShellProps> = ({
  title,
  onClose,
  children,
  rightSlot,
  maxWidthClass = 'max-w-4xl',
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
    <div
      className={`w-full ${maxWidthClass} max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border-2 border-slate-950 shadow-2xl overflow-hidden text-white`}
    >
      <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 border-b-2 border-slate-950 shrink-0">
        <h2 className="font-display text-2xl font-bold arcade-stroke-sm">{title}</h2>
        <div className="flex items-center gap-3">
          {rightSlot}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-slate-950/40 hover:bg-slate-950/70 border border-white/20 flex items-center justify-center transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="p-6 overflow-y-auto">{children}</div>
    </div>
  </div>
);

type LockerTab =
  | 'character'
  | 'skin'
  | 'costume'
  | 'hat'
  | 'face'
  | 'celebration'
  | 'victoryPose'
  | 'trail';

interface CharacterModalProps {
  profile: PlayerProfile;
  onEquipCosmetics: (payload: {
    nickname?: string;
    characterId?: string;
    skinId?: string;
    costumeId?: string;
    faceId?: string;
    hatId?: string;
    celebrationId?: string;
    victoryPoseId?: string;
    trailId?: string;
  }) => Promise<void> | void;
  onOpenShop: () => void;
  onClose: () => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  profile,
  onEquipCosmetics,
  onOpenShop,
  onClose,
}) => {
  const [tab, setTab] = useState<LockerTab>('character');
  const [nameInput, setNameInput] = useState(profile.nickname);
  const [previewAnim, setPreviewAnim] = useState<CharacterAnimState>('idle');

  const hats = ACCESSORIES.filter((a) => a.type === 'hat');
  const trails = ACCESSORIES.filter((a) => a.type === 'trail');
  const equippedChar = getCharacterById(profile.equippedCharacterId);

  const handleSaveName = () => {
    const cleaned = nameInput.trim().slice(0, 20) || 'Challenger';
    setNameInput(cleaned);
    soundEngine.playClick();
    void onEquipCosmetics({ nickname: cleaned });
  };

  const tabs: Array<{ id: LockerTab; label: string }> = [
    { id: 'character', label: 'Characters' },
    { id: 'skin', label: 'Skins' },
    { id: 'costume', label: 'Costumes' },
    { id: 'hat', label: 'Hats' },
    { id: 'face', label: 'Faces' },
    { id: 'celebration', label: 'Celebrations' },
    { id: 'victoryPose', label: 'Victory Poses' },
    { id: 'trail', label: 'Trails' },
  ];

  return (
    <ModalShell title="Character Customizer" onClose={onClose} maxWidthClass="max-w-5xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live 3D Bean Preview */}
        <div className="lg:col-span-5 space-y-4">
          <CharacterPreview3D
            characterId={profile.equippedCharacterId}
            skinId={profile.equippedSkinId}
            hatId={profile.equippedHatId}
            costumeId={profile.equippedCostumeId}
            faceId={profile.equippedFaceId}
            celebrationId={profile.equippedCelebrationId}
            victoryPoseId={profile.equippedVictoryPoseId}
            animState={previewAnim}
            heightClassName="h-72"
          />
          <div className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-bold text-white">{equippedChar.name}</span>
              <span className="text-slate-400"> · {equippedChar.abilityName}</span>
            </div>
            <span className="text-[11px] font-semibold text-amber-300 shrink-0">
              {equippedChar.abilityId === 'none'
                ? 'Standard'
                : equippedChar.abilityId === 'teleport'
                ? 'Next Check Point'
                : equippedChar.abilityId === 'bunnyBounce'
                ? 'Extra-High Jump'
                : equippedChar.abilityId === 'swiftSlice'
                ? 'Directional Dash'
                : equippedChar.abilityId === 'turboDash'
                ? `${equippedChar.durationSec}s Speed Burst`
                : equippedChar.abilityId === 'vanish'
                ? `${equippedChar.durationSec}s Stealth`
                : equippedChar.abilityId === 'bambooShield' || equippedChar.abilityId === 'royalGuard'
                ? `${equippedChar.durationSec}s Shield`
                : equippedChar.abilityId === 'zeroGravity'
                ? `${equippedChar.durationSec}s Low-G`
                : equippedChar.maxTargets
                ? `Captures ${equippedChar.maxTargets}`
                : `${equippedChar.radiusMeters}m · ${equippedChar.durationSec}s`}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                ['idle', 'Idle'],
                ['run', 'Run'],
                ['celebrate', 'Celebrate'],
                ['victory', 'Victory'],
              ] as Array<[CharacterAnimState, string]>
            ).map(([st, label]) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setPreviewAnim(st);
                }}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  previewAnim === st
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Challenger Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                maxLength={20}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={handleSaveName}
                className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition"
              >
                Save
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenShop();
            }}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition"
          >
            Unlock More Cosmetics in Shop
          </button>
        </div>

        {/* Right: Category Locker */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-950 border border-slate-800">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id);
                  if (t.id === 'celebration') setPreviewAnim('celebrate');
                  else if (t.id === 'victoryPose') setPreviewAnim('victory');
                  else if (previewAnim === 'celebrate' || previewAnim === 'victory') {
                    setPreviewAnim('idle');
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'character' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {PLAYABLE_CHARACTERS.map((charDef) => {
                const unlocked = profile.unlockedCharacters.includes(charDef.id);
                const equipped = profile.equippedCharacterId === charDef.id;
                return (
                  <button
                    key={charDef.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ characterId: charDef.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition space-y-2 ${
                      equipped
                        ? 'bg-amber-500/15 border-amber-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-65 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className="w-9 h-9 rounded-xl shrink-0 border-2 border-white/25"
                          style={{
                            background: `linear-gradient(135deg, ${charDef.primaryColor}, ${charDef.accentColor})`,
                          }}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate">{charDef.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {charDef.title} · {charDef.bodyType === 'heavy' ? 'Heavyweight' : charDef.rarity}
                          </div>
                        </div>
                      </div>
                      {equipped ? (
                        <Check className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : null}
                    </div>
                    <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-2.5 py-2 text-[11px]">
                      <div className="font-bold text-sky-300">
                        {charDef.abilityName}
                        {charDef.abilityId !== 'none' ? ` · ${charDef.cooldownSec}s CD` : ''}
                      </div>
                      <div className="text-slate-300 mt-0.5">{charDef.abilityDescription}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'skin' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {SKINS.map((skin) => {
                const unlocked = profile.unlockedSkins.includes(skin.id);
                const equipped = profile.equippedSkinId === skin.id;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ skinId: skin.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition flex items-center gap-3 ${
                      equipped
                        ? 'bg-amber-500/15 border-amber-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-xl shrink-0 border-2 border-white/20"
                      style={{
                        background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.secondaryColor})`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold truncate">{skin.name}</div>
                      <div className="text-xs text-slate-400">
                        {equipped ? 'Equipped' : unlocked ? skin.rarity : 'Locked (Shop)'}
                      </div>
                    </div>
                    {equipped ? (
                      <Check className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : !unlocked ? (
                      <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'costume' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {COSTUMES.map((costume) => {
                const unlocked = profile.unlockedCostumes.includes(costume.id);
                const equipped = profile.equippedCostumeId === costume.id;
                return (
                  <button
                    key={costume.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ costumeId: costume.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-amber-500/15 border-amber-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/25"
                          style={{ backgroundColor: costume.primaryColor }}
                        />
                        <span className="text-sm font-bold truncate">{costume.name}</span>
                      </div>
                      {equipped ? (
                        <Check className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{costume.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'hat' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {hats.map((hat) => {
                const unlocked = profile.unlockedAccessories.includes(hat.id);
                const equipped = profile.equippedHatId === hat.id;
                return (
                  <button
                    key={hat.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ hatId: hat.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-sky-500/15 border-sky-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{hat.name}</span>
                      {equipped ? (
                        <Check className="w-4 h-4 text-sky-400" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{hat.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'face' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {FACE_DESIGNS.map((face) => {
                const unlocked = profile.unlockedFaces.includes(face.id);
                const equipped = profile.equippedFaceId === face.id;
                return (
                  <button
                    key={face.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ faceId: face.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-amber-500/15 border-amber-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{face.name}</span>
                      {equipped ? (
                        <Check className="w-4 h-4 text-amber-400" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{face.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'celebration' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {CELEBRATIONS.map((celeb) => {
                const unlocked = profile.unlockedCelebrations.includes(celeb.id);
                const equipped = profile.equippedCelebrationId === celeb.id;
                return (
                  <button
                    key={celeb.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      setPreviewAnim('celebrate');
                      void onEquipCosmetics({ celebrationId: celeb.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-pink-500/15 border-pink-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{celeb.name}</span>
                      {equipped ? (
                        <Check className="w-4 h-4 text-pink-400" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{celeb.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'victoryPose' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {VICTORY_POSES.map((pose) => {
                const unlocked = profile.unlockedVictoryPoses.includes(pose.id);
                const equipped = profile.equippedVictoryPoseId === pose.id;
                return (
                  <button
                    key={pose.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      setPreviewAnim('victory');
                      void onEquipCosmetics({ victoryPoseId: pose.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-amber-500/15 border-amber-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{pose.name}</span>
                      {equipped ? (
                        <Check className="w-4 h-4 text-amber-400" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{pose.description}</p>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'trail' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[26rem] overflow-y-auto pr-1">
              {trails.map((trail) => {
                const unlocked = profile.unlockedAccessories.includes(trail.id);
                const equipped = profile.equippedTrailId === trail.id;
                return (
                  <button
                    key={trail.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      soundEngine.playClick();
                      void onEquipCosmetics({ trailId: trail.id });
                    }}
                    className={`rounded-2xl p-3.5 text-left border transition ${
                      equipped
                        ? 'bg-emerald-500/15 border-emerald-400'
                        : unlocked
                        ? 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-bold">{trail.name}</span>
                      {equipped ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : !unlocked ? (
                        <Lock className="w-4 h-4 text-slate-500" />
                      ) : null}
                    </div>
                    <p className="text-xs text-slate-400">{trail.description}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

type ShopTab =
  | 'daily'
  | 'character'
  | 'skin'
  | 'costume'
  | 'hat'
  | 'face'
  | 'celebration'
  | 'posesTrails';

function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface ShopModalProps {
  profile: PlayerProfile;
  dailyShop: DailyShopCatalog | null;
  onPurchaseItem: (itemId: string) => Promise<{ pricePaid: number }>;
  onEquipCosmetics: (payload: {
    characterId?: string;
    skinId?: string;
    costumeId?: string;
    faceId?: string;
    hatId?: string;
    celebrationId?: string;
    victoryPoseId?: string;
    trailId?: string;
  }) => Promise<void> | void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  profile,
  dailyShop,
  onPurchaseItem,
  onEquipCosmetics,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTab>('daily');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [shopError, setShopError] = useState<string | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const effectiveDaily = useMemo(() => dailyShop ?? getDailyShopCatalog(new Date()), [dailyShop]);
  const allItems = useMemo(() => getAllPurchasableCatalog(), []);

  const offerById = useMemo(() => {
    const map = new Map<string, (typeof effectiveDaily.offers)[number]>();
    effectiveDaily.offers.forEach((o) => map.set(o.itemId, o));
    return map;
  }, [effectiveDaily]);

  const resetCountdown = formatCountdownMs(
    new Date(effectiveDaily.nextResetIso).getTime() - nowMs
  );

  const visibleItems = useMemo(() => {
    if (tab === 'daily') {
      return effectiveDaily.offers.map((o) => ({
        itemId: o.itemId,
        category: o.category,
        name: o.name,
        description: o.description,
        rarity: o.rarity,
        price: o.discountedPrice,
        originalPrice: o.originalPrice,
        discountPercent: o.discountPercent,
        previewColor: o.previewColor,
      }));
    }
    return allItems
      .filter((item) => {
        if (tab === 'posesTrails') {
          return item.category === 'victoryPose' || item.category === 'trail';
        }
        return item.category === tab;
      })
      .map((item) => {
        const offer = offerById.get(item.itemId);
        return {
          ...item,
          price: offer ? offer.discountedPrice : item.price,
          originalPrice: offer ? offer.originalPrice : item.price,
          discountPercent: offer ? offer.discountPercent : 0,
        };
      });
  }, [tab, effectiveDaily, allItems, offerById]);

  const activePreviewItem = useMemo(() => {
    return (
      visibleItems.find((i) => i.itemId === selectedId) ??
      allItems.find((i) => i.itemId === selectedId) ??
      visibleItems[0] ??
      null
    );
  }, [visibleItems, allItems, selectedId]);

  const previewCharacterId =
    activePreviewItem?.category === 'character'
      ? activePreviewItem.itemId
      : profile.equippedCharacterId;
  const previewSkinId =
    activePreviewItem?.category === 'skin' ? activePreviewItem.itemId : profile.equippedSkinId;
  const previewCostumeId =
    activePreviewItem?.category === 'costume'
      ? activePreviewItem.itemId
      : profile.equippedCostumeId;
  const previewHatId =
    activePreviewItem?.category === 'hat' ? activePreviewItem.itemId : profile.equippedHatId;
  const previewFaceId =
    activePreviewItem?.category === 'face' ? activePreviewItem.itemId : profile.equippedFaceId;
  const previewCelebrationId =
    activePreviewItem?.category === 'celebration'
      ? activePreviewItem.itemId
      : profile.equippedCelebrationId;
  const previewVictoryPoseId =
    activePreviewItem?.category === 'victoryPose'
      ? activePreviewItem.itemId
      : profile.equippedVictoryPoseId;
  const previewAnimState: CharacterAnimState =
    activePreviewItem?.category === 'celebration'
      ? 'celebrate'
      : activePreviewItem?.category === 'victoryPose'
      ? 'victory'
      : 'idle';

  const handleEquipCategory = (itemId: string, category: CosmeticCategory) => {
    soundEngine.playClick();
    if (category === 'character') void onEquipCosmetics({ characterId: itemId });
    else if (category === 'skin') void onEquipCosmetics({ skinId: itemId });
    else if (category === 'costume') void onEquipCosmetics({ costumeId: itemId });
    else if (category === 'hat') void onEquipCosmetics({ hatId: itemId });
    else if (category === 'face') void onEquipCosmetics({ faceId: itemId });
    else if (category === 'celebration') void onEquipCosmetics({ celebrationId: itemId });
    else if (category === 'victoryPose') void onEquipCosmetics({ victoryPoseId: itemId });
    else if (category === 'trail') void onEquipCosmetics({ trailId: itemId });
  };

  const isEquipped = (itemId: string, category: CosmeticCategory) => {
    if (category === 'character') return profile.equippedCharacterId === itemId;
    if (category === 'skin') return profile.equippedSkinId === itemId;
    if (category === 'costume') return profile.equippedCostumeId === itemId;
    if (category === 'hat') return profile.equippedHatId === itemId;
    if (category === 'face') return profile.equippedFaceId === itemId;
    if (category === 'celebration') return profile.equippedCelebrationId === itemId;
    if (category === 'victoryPose') return profile.equippedVictoryPoseId === itemId;
    if (category === 'trail') return profile.equippedTrailId === itemId;
    return false;
  };

  const handleBuy = async (itemId: string, price: number, name: string) => {
    if (purchasingId || profile.coins < price || isItemOwned(profile, itemId)) return;
    setPurchasingId(itemId);
    setShopError(null);
    setShopNotice(null);
    try {
      const res = await onPurchaseItem(itemId);
      soundEngine.playPurchase();
      setShopNotice(`Unlocked & equipped ${name} for ${res.pricePaid} Coins!`);
    } catch (err: any) {
      setShopError(err?.message || 'Unable to complete purchase.');
    } finally {
      setPurchasingId(null);
    }
  };

  const shopTabs: Array<{ id: ShopTab; label: string }> = [
    { id: 'daily', label: 'Daily Offers' },
    { id: 'character', label: 'Characters' },
    { id: 'skin', label: 'Skins' },
    { id: 'costume', label: 'Costumes' },
    { id: 'hat', label: 'Hats' },
    { id: 'face', label: 'Faces' },
    { id: 'celebration', label: 'Celebrations' },
    { id: 'posesTrails', label: 'Poses & Trails' },
  ];

  const previewOwned = activePreviewItem ? isItemOwned(profile, activePreviewItem.itemId) : false;
  const previewPrice = activePreviewItem
    ? offerById.get(activePreviewItem.itemId)?.discountedPrice ?? activePreviewItem.price
    : 0;
  const previewCanAfford = activePreviewItem ? profile.coins >= previewPrice : false;
  const previewCharDetails =
    activePreviewItem?.category === 'character'
      ? getCharacterById(activePreviewItem.itemId)
      : null;

  return (
    <ModalShell
      title="Arena Cosmetic Shop"
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      rightSlot={
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-1.5 font-mono-nums text-sm font-bold text-amber-400">
          <Coins className="w-4 h-4" />
          <span>{profile.coins}</span>
        </div>
      }
    >
      {shopError && (
        <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {shopError}
        </div>
      )}
      {shopNotice && (
        <div className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-2.5 text-xs font-semibold text-emerald-200">
          {shopNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Interactive 3D Preview Before Purchase */}
        <div className="lg:col-span-5 space-y-3">
          <CharacterPreview3D
            characterId={previewCharacterId}
            skinId={previewSkinId}
            hatId={previewHatId}
            costumeId={previewCostumeId}
            faceId={previewFaceId}
            celebrationId={previewCelebrationId}
            victoryPoseId={previewVictoryPoseId}
            animState={previewAnimState}
            heightClassName="h-72"
          />

          {activePreviewItem && (
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    3D Preview · {activePreviewItem.rarity}
                  </div>
                  <h3 className="font-display text-xl font-bold text-white">
                    {activePreviewItem.name}
                  </h3>
                </div>
                {offerById.has(activePreviewItem.itemId) && (
                  <span className="px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold">
                    -{offerById.get(activePreviewItem.itemId)!.discountPercent}% TODAY
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{activePreviewItem.description}</p>
              {previewCharDetails && (
                <div className="rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 text-xs space-y-0.5">
                  <div className="font-bold text-amber-300">
                    Ability: {previewCharDetails.abilityName} (Key F · {previewCharDetails.cooldownSec}s CD)
                  </div>
                  <div className="text-slate-300">{previewCharDetails.abilityDescription}</div>
                </div>
              )}

              {previewOwned ? (
                <button
                  type="button"
                  onClick={() =>
                    handleEquipCategory(activePreviewItem.itemId, activePreviewItem.category)
                  }
                  className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs transition hover:bg-emerald-500/30"
                >
                  {isEquipped(activePreviewItem.itemId, activePreviewItem.category)
                    ? 'Currently Equipped'
                    : 'Owned · Equip Now'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!previewCanAfford || purchasingId === activePreviewItem.itemId}
                  onClick={() =>
                    void handleBuy(
                      activePreviewItem.itemId,
                      previewPrice,
                      activePreviewItem.name
                    )
                  }
                  className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                    previewCanAfford
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-105 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>
                    {purchasingId === activePreviewItem.itemId
                      ? 'Purchasing...'
                      : previewCanAfford
                      ? `Buy Now · ${previewPrice} Coins`
                      : `Insufficient Coins (${previewPrice} Required)`}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Daily Rotation Banner + Catalog Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Daily Rotating Banner */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-950 to-amber-950/60 border border-amber-400/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-amber-300">
                  Daily Rotating Offers ({effectiveDaily.dateKey})
                </div>
                <div className="text-[11px] text-slate-300">
                  4 featured cosmetics discounted 20%–35% today
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-mono-nums text-xs font-bold text-sky-300">
              <Clock className="w-3.5 h-3.5" />
              <span>Resets in {resetCountdown}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-slate-950 border border-slate-800">
            {shopTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTab(t.id);
                  setSelectedId(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[25rem] overflow-y-auto pr-1">
            {visibleItems.map((item) => {
              const owned = isItemOwned(profile, item.itemId);
              const equipped = isEquipped(item.itemId, item.category);
              const canAfford = profile.coins >= item.price;
              const isSelected = activePreviewItem?.itemId === item.itemId;
              return (
                <div
                  key={item.itemId}
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedId(item.itemId);
                  }}
                  className={`rounded-2xl p-3.5 border cursor-pointer transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-slate-800 border-sky-400 shadow-lg'
                      : 'bg-slate-800/55 border-slate-700/80 hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl shrink-0 border border-white/20"
                        style={{ backgroundColor: item.previewColor }}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">{item.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {item.rarity} · {item.category === 'victoryPose' ? 'Pose' : item.category}
                        </div>
                      </div>
                    </div>
                    {item.discountPercent > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono-nums text-[10px] font-bold flex items-center gap-0.5 shrink-0">
                        <Tag className="w-2.5 h-2.5" />-{item.discountPercent}%
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] text-slate-400 truncate">
                      {isSelected ? 'Previewing on 3D Bean' : 'Click to Preview'}
                    </span>

                    {owned ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEquipCategory(item.itemId, item.category);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold shrink-0"
                      >
                        {equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford || purchasingId === item.itemId}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(item.itemId);
                          void handleBuy(item.itemId, item.price, item.name);
                        }}
                        className={`px-3 py-1.5 rounded-xl font-mono-nums text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-900 text-slate-500 border border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        <Coins className="w-3.5 h-3.5" />
                        {item.discountPercent > 0 && (
                          <span className="line-through opacity-60 text-[10px]">
                            {item.originalPrice}
                          </span>
                        )}
                        <span>{item.price}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalShell>
  );
};

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ entries, onClose }) => (
  <ModalShell title="Arena Leaderboard" onClose={onClose} maxWidthClass="max-w-3xl">
    <div className="rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden">
      <div className="grid grid-cols-12 px-4 py-3 text-xs font-semibold text-slate-400 border-b border-slate-800">
        <div className="col-span-2">Rank</div>
        <div className="col-span-4">Challenger</div>
        <div className="col-span-2 text-right">Level</div>
        <div className="col-span-2 text-right">Crowns</div>
        <div className="col-span-2 text-right">Best</div>
      </div>
      <div className="divide-y divide-slate-800/70">
        {entries.map((entry, idx) => {
          const skin = getSkinById(entry.skinId);
          return (
            <div
              key={entry.id}
              className={`grid grid-cols-12 items-center px-4 py-3 text-sm ${
                entry.isLocal ? 'bg-amber-500/10 text-amber-300 font-semibold' : 'text-slate-200'
              }`}
            >
              <div className="col-span-2 font-mono-nums font-bold">
                {idx === 0 ? (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <Trophy className="w-4 h-4" /> 1
                  </span>
                ) : (
                  `#${idx + 1}`
                )}
              </div>
              <div className="col-span-4 flex items-center gap-2.5 min-w-0">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0"
                  style={{ backgroundColor: skin.primaryColor }}
                />
                <span className="truncate">
                  {entry.name} {entry.isLocal ? '(You)' : ''}
                </span>
              </div>
              <div className="col-span-2 text-right font-mono-nums text-xs text-sky-300 font-bold">
                Lv.{entry.level ?? 1}
              </div>
              <div className="col-span-2 text-right font-mono-nums flex items-center justify-end gap-1">
                <Crown className="w-3.5 h-3.5 text-yellow-400" />
                <span>{entry.crowns}</span>
              </div>
              <div className="col-span-2 text-right font-mono-nums text-slate-400 text-xs">
                {entry.bestTimeSec !== null ? `${entry.bestTimeSec.toFixed(2)}s` : '—'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </ModalShell>
);

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const qualities: QualityLevel[] = ['low', 'medium', 'high'];
  const mobileModes: Array<'auto' | 'always' | 'off'> = ['auto', 'always', 'off'];

  return (
    <ModalShell title="Settings" onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold mb-2">Graphics Quality</label>
          <div className="grid grid-cols-3 gap-2">
            {qualities.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, quality: q });
                }}
                className={`py-2.5 rounded-xl text-sm font-bold capitalize border transition ${
                  settings.quality === q
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span>Music Volume</span>
              <span className="font-mono-nums text-amber-400">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) =>
                onUpdateSettings({ ...settings, musicVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-sm font-semibold mb-2">
              <span>SFX Volume</span>
              <span className="font-mono-nums text-amber-400">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) =>
                onUpdateSettings({ ...settings, sfxVolume: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-400"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold mb-2">
            <span>Camera Sensitivity</span>
            <span className="font-mono-nums text-sky-400">
              {settings.cameraSensitivity.toFixed(1)}x
            </span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.2}
            step={0.1}
            value={settings.cameraSensitivity}
            onChange={(e) =>
              onUpdateSettings({ ...settings, cameraSensitivity: parseFloat(e.target.value) })
            }
            className="w-full accent-sky-400"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold mb-2">On-Screen Touch Controls</label>
          <div className="grid grid-cols-3 gap-2">
            {mobileModes.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, showMobileControls: m });
                }}
                className={`py-2 rounded-xl text-sm font-bold capitalize border transition ${
                  settings.showMobileControls === m
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.invertY}
              onChange={(e) => onUpdateSettings({ ...settings, invertY: e.target.checked })}
              className="w-4 h-4 accent-amber-400"
            />
            <span className="text-sm font-medium">Invert Camera Y-Axis</span>
          </label>

          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showPlayerNames}
              onChange={(e) =>
                onUpdateSettings({ ...settings, showPlayerNames: e.target.checked })
              }
              className="w-4 h-4 accent-amber-400"
            />
            <span className="text-sm font-medium">Show Player Name Tags</span>
          </label>
        </div>
      </div>
    </ModalShell>
  );
};
