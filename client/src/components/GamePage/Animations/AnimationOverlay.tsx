import { useEffect, useRef, useState, type JSX } from 'react';
import { getCardDetails, getNobleDetails } from '../../../utils/cardUtils';
import { ALL_GEMS, GEM_CONFIG, GEM_IMAGES } from '../../../constants/gems';
import type { TokenType } from '../../../types';
import { GemToken } from '../../Gems';

export interface CardAnimationPayload {
  id: string;
  type: 'card';
  cardId?: string;
  tier?: 1 | 2 | 3;
  isFaceDown?: boolean;
  pauseMs?: number;
  from: { x: number; y: number; width: number; height: number };
  to: { x: number; y: number; width: number; height: number };
}

export interface NobleAnimationPayload {
  id: string;
  type: 'noble';
  nobleId: string;
  from: { x: number; y: number; width: number; height: number };
  to: { x: number; y: number; width: number; height: number };
}

export interface TokenAnimationPayload {
  id: string;
  type: 'token';
  gem: TokenType;
  count?: number;
  pauseMs?: number;
  targetPlayerId?: string;
  from: { x: number; y: number; width: number; height: number };
  to: { x: number; y: number; width: number; height: number };
}

export type AnimationPayload =
  | CardAnimationPayload
  | NobleAnimationPayload
  | TokenAnimationPayload;
export type AnimationPayloadInput =
  | Omit<CardAnimationPayload, 'id'>
  | Omit<NobleAnimationPayload, 'id'>
  | Omit<TokenAnimationPayload, 'id'>;

// Helper to render a gliding card
const AnimatedFlyingCard = ({ item }: { item: CardAnimationPayload }) => {
  const [animating, setAnimating] = useState<boolean>(false);
  const [arrived, setArrived] = useState<boolean>(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimating(true);
    });
    let pauseTimer: ReturnType<typeof setTimeout> | null = null;
    if (item.pauseMs && item.pauseMs > 0) {
      pauseTimer = setTimeout(() => {
        setArrived(true);
      }, 380);
    }
    return () => {
      cancelAnimationFrame(frame);
      if (pauseTimer) clearTimeout(pauseTimer);
    };
  }, [item.pauseMs]);

  const dx = item.to.x - item.from.x;
  const dy = item.to.y - item.from.y;
  // Uniform scaling to strictly preserve card 180:250 aspect ratio without distortion
  const scale = item.from.width > 0 && item.to.width > 0 ? item.to.width / item.from.width : 1;

  const cardDetails = item.cardId ? getCardDetails(item.cardId) : null;
  const roman = item.tier === 3 ? 'III' : item.tier === 2 ? 'II' : 'I';

  // Cost circles for full development card view
  const costEntries = cardDetails
    ? ALL_GEMS
        .map((gem) => ({ gem, count: cardDetails.cost[gem] }))
        .filter((c) => c.count > 0)
    : [];
  const costRows: (typeof costEntries)[] = [];
  for (let i = 0; i < costEntries.length; i += 2) {
    costRows.push(costEntries.slice(i, i + 2));
  }

  return (
    <div
      style={{
        position: 'fixed',
        left: item.from.x,
        top: item.from.y,
        width: item.from.width,
        height: item.from.height,
        transformOrigin: 'top left',
        transform: animating
          ? `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`
          : 'translate3d(0, 0, 0) scale(1)',
        transition:
          'transform 380ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 380ms ease-out, box-shadow 250ms ease-in-out, border-color 250ms ease-in-out',
        opacity: animating ? 1 : 0.95,
        zIndex: 9999,
        pointerEvents: 'none',
        clipPath: 'inset(0 round 8px)',
        boxShadow: arrived
          ? '0 0 24px rgba(243, 214, 121, 0.85), 0 12px 32px rgba(0, 0, 0, 0.8)'
          : '0 10px 25px rgba(0, 0, 0, 0.6)',
        border: arrived ? '2.5px solid #F3D679' : '2px solid #B8923A',
      }}
      className="rounded-lg overflow-hidden select-none"
    >
      {item.isFaceDown || !cardDetails ? (
        <div className="w-full h-full bg-[#1B1712] flex flex-col items-center justify-center p-2 text-center text-[#B8923A] rounded-[6px]">
          <span className="font-cinzel font-bold text-xl leading-none">{roman}</span>
        </div>
      ) : (
        <div
          className="relative w-full h-full flex flex-col justify-between rounded-[6px] overflow-hidden"
          style={{ clipPath: 'inset(0 round 6px)' }}
        >
          <img
            src={`/assets/cards/level${cardDetails.tier}/${cardDetails.imageId || cardDetails.id}.jpg`}
            alt=""
            className="absolute inset-0 w-full h-full object-cover rounded-[6px] pointer-events-none select-none"
            style={{ borderRadius: '6px', clipPath: 'inset(0 round 6px)' }}
          />
          {/* Header */}
          <div className="relative z-10 px-1 py-0.5 flex items-center justify-between bg-black/60 rounded-t-[6px]">
            <span className="font-garamond font-bold text-sm text-white drop-shadow">
              {cardDetails.points > 0 ? cardDetails.points : ''}
            </span>
            {GEM_IMAGES[cardDetails.bonus] && (
              <img
                src={GEM_IMAGES[cardDetails.bonus]}
                alt=""
                className="w-3.5 h-3.5 object-contain drop-shadow"
              />
            )}
          </div>

          {/* Bottom Cost Circles */}
          {costRows.length > 0 && (
            <div className="relative z-10 mt-auto p-1 shrink-0 rounded-b-[6px]">
              <div className="flex flex-col-reverse gap-0.5 items-start w-fit">
                {costRows.map((row, rowIdx) => (
                  <div key={rowIdx} className="flex items-center gap-0.5">
                    {row.map((c) => {
                      const costConfig = GEM_CONFIG[c.gem];
                      const gemImg = GEM_IMAGES[c.gem];
                      return (
                        <div
                          key={c.gem}
                          className="relative w-4 h-4 rounded-full flex items-center justify-center font-garamond font-bold text-[10px] shadow-sm border border-white/80 select-none leading-none shrink-0"
                          style={{ backgroundColor: costConfig.mainColor, color: costConfig.textColor }}
                        >
                          {c.count}
                          {gemImg && (
                            <img
                              src={gemImg}
                              alt=""
                              className="absolute -top-0.5 -right-0.5 w-2 h-2 object-contain drop-shadow pointer-events-none select-none z-10"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Helper to render a gliding noble tile
const AnimatedFlyingNoble = ({ item }: { item: NobleAnimationPayload }) => {
  const [animating, setAnimating] = useState<boolean>(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimating(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const dx = item.to.x - item.from.x;
  const dy = item.to.y - item.from.y;
  // Uniform scaling to strictly preserve noble 140:164 aspect ratio without distortion
  const scale = item.from.width > 0 && item.to.width > 0 ? item.to.width / item.from.width : 1;
  const noble = getNobleDetails(item.nobleId);

  return (
    <div
      style={{
        position: 'fixed',
        left: item.from.x,
        top: item.from.y,
        width: item.from.width,
        height: item.from.height,
        transformOrigin: 'top left',
        transform: animating
          ? `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`
          : 'translate3d(0, 0, 0) scale(1)',
        transition: 'transform 420ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 420ms ease-out',
        opacity: animating ? 0.95 : 1,
        zIndex: 9999,
        pointerEvents: 'none',
        clipPath: 'inset(0 round 8px)',
      }}
      className="rounded-lg overflow-hidden border-2 border-[#B8923A] shadow-2xl select-none bg-cover bg-top"
    >
      {noble && (
        <img
          src={`/assets/nobles/${noble.id}.jpg`}
          alt=""
          className="w-full h-full object-cover rounded-[6px]"
          style={{ borderRadius: '6px', clipPath: 'inset(0 round 6px)' }}
        />
      )}
    </div>
  );
};

// Helper to render a gliding and pausing gem token
const AnimatedFlyingToken = ({ item }: { item: TokenAnimationPayload }) => {
  const [animating, setAnimating] = useState<boolean>(false);
  const [arrived, setArrived] = useState<boolean>(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setAnimating(true);
    });
    let pauseTimer: ReturnType<typeof setTimeout> | null = null;
    if (item.pauseMs && item.pauseMs > 0) {
      pauseTimer = setTimeout(() => {
        setArrived(true);
      }, 380);
    }
    return () => {
      cancelAnimationFrame(frame);
      if (pauseTimer) clearTimeout(pauseTimer);
    };
  }, [item.pauseMs]);

  const dx = item.to.x - item.from.x;
  const dy = item.to.y - item.from.y;
  const config = GEM_CONFIG[item.gem];

  return (
    <div
      style={{
        position: 'fixed',
        left: item.from.x,
        top: item.from.y,
        width: item.from.width,
        height: item.from.height,
        transformOrigin: 'center center',
        transform: animating
          ? `translate3d(${dx}px, ${dy}px, 0) scale(${arrived ? 1.18 : 1})`
          : 'translate3d(0, 0, 0) scale(1)',
        transition:
          'transform 380ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity 380ms ease-out, filter 250ms ease-in-out',
        opacity: animating ? 1 : 0.95,
        zIndex: 9999,
        pointerEvents: 'none',
        filter: arrived
          ? 'drop-shadow(0 0 16px rgba(243, 214, 121, 0.9)) drop-shadow(0 8px 16px rgba(0, 0, 0, 0.7))'
          : 'drop-shadow(0 6px 12px rgba(0, 0, 0, 0.5))',
      }}
      className="relative flex items-center justify-center select-none"
    >
      <GemToken gem={item.gem} size={item.from.width || 48} />
      {item.count && item.count > 1 ? (
        <div
          className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full border border-white/80 flex items-center justify-center shadow-md select-none font-garamond font-bold text-xs leading-none"
          style={{ backgroundColor: config.mainColor, color: config.textColor }}
        >
          +{item.count}
        </div>
      ) : null}
    </div>
  );
};

export const AnimationOverlay = ({
  animations,
  onAnimationEnd,
}: {
  animations: AnimationPayload[];
  onAnimationEnd: (id: string) => void;
}): JSX.Element | null => {
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    // Schedule timers for any newly added animations
    animations.forEach((anim) => {
      if (!timersRef.current.has(anim.id)) {
        const baseDuration = anim.type === 'noble' ? 440 : 400;
        const pause =
          (anim.type === 'card' || anim.type === 'token') && anim.pauseMs
            ? anim.pauseMs
            : 0;
        const duration = baseDuration + pause;
        const timer = setTimeout(() => {
          timersRef.current.delete(anim.id);
          onAnimationEnd(anim.id);
        }, duration);
        timersRef.current.set(anim.id, timer);
      }
    });

    // Clean up timers for animations that are no longer in the list
    const activeIds = new Set(animations.map((a) => a.id));
    timersRef.current.forEach((timer, id) => {
      if (!activeIds.has(id)) {
        clearTimeout(timer);
        timersRef.current.delete(id);
      }
    });
  }, [animations, onAnimationEnd]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  if (animations.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden">
      {animations.map((anim) => {
        if (anim.type === 'card') {
          return <AnimatedFlyingCard key={anim.id} item={anim} />;
        }
        if (anim.type === 'noble') {
          return <AnimatedFlyingNoble key={anim.id} item={anim} />;
        }
        if (anim.type === 'token') {
          return <AnimatedFlyingToken key={anim.id} item={anim} />;
        }
        return null;
      })}
    </div>
  );
};
