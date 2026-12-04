import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight, Flame } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';

interface DailyPollItem {
  id: string;
  questionVi: string;
  questionEn: string;
  optionA: {
    labelVi: string;
    labelEn: string;
    subVi: string;
    subEn: string;
    baseVotes: number;
    productSlug: string;
    productNameVi: string;
    productNameEn: string;
  };
  optionB: {
    labelVi: string;
    labelEn: string;
    subVi: string;
    subEn: string;
    baseVotes: number;
    productSlug: string;
    productNameVi: string;
    productNameEn: string;
  };
}

const DAILY_POLLS: DailyPollItem[] = [
  {
    id: 'phin-vs-coldbrew',
    questionVi: 'Sáng nay bạn chọn kèo nào để khởi động ngày mới?',
    questionEn: 'Which morning ritual wins your vote today?',
    optionA: {
      labelVi: 'Phin Sữa Đá Truyền Thống',
      labelEn: 'Traditional Iced Milk Phin',
      subVi: 'Đậm đặc nội lực · Nhỏ từng giọt',
      subEn: 'Syrupy strength · Slow drip',
      baseVotes: 428,
      productSlug: 'roar-phin-heritage',
      productNameVi: 'ROAR Phin Di Sản',
      productNameEn: 'ROAR Phin Heritage',
    },
    optionB: {
      labelVi: 'Cold Brew Thanh Mát',
      labelEn: 'Crisp Highland Cold Brew',
      subVi: 'Êm dịu ít chua · Hương hoa quả',
      subEn: 'Silky low-acid · Floral finish',
      baseVotes: 291,
      productSlug: 'arabica-selection',
      productNameVi: 'Arabica Selection Cầu Đất',
      productNameEn: 'Cau Dat Arabica Selection',
    },
  },
  {
    id: 'robusta-vs-arabica',
    questionVi: 'Giữa 2 cực hương vị Việt Nam, bạn thuộc team nào?',
    questionEn: 'Between Vietnam’s two iconic bean worlds, pick your side:',
    optionA: {
      labelVi: 'Team Robusta Đắk Lắk Đậm Sâu',
      labelEn: 'Dak Lak Robusta Boldness',
      subVi: 'Sô-cô-la đen · Tỉnh táo tức thì',
      subEn: 'Dark chocolate · Instant focus',
      baseVotes: 512,
      productSlug: 'robusta-house-blend',
      productNameVi: 'Robusta House Blend',
      productNameEn: 'Robusta House Blend',
    },
    optionB: {
      labelVi: 'Team Arabica Cầu Đất Thơm Thanh',
      labelEn: 'Cau Dat Arabica Aromatics',
      subVi: 'Hoa nhài · Cam chanh · Hậu mật ong',
      subEn: 'Jasmine · Citrus · Honey finish',
      baseVotes: 379,
      productSlug: 'ca-phe-rang-xay-thom-500g',
      productNameVi: 'ROAR Rang Xay Thơm (500g)',
      productNameEn: 'ROAR Aromatic Ground (500g)',
    },
  },
  {
    id: 'black-vs-salted',
    questionVi: 'Gu uống đá quen thuộc mỗi chiều của bạn là gì?',
    questionEn: 'Your go-to iced coffee style in the afternoon?',
    optionA: {
      labelVi: 'Đen Đá Không Đường',
      labelEn: 'Pure Iced Black Coffee',
      subVi: 'Trọn vị rang mộc nguyên bản',
      subEn: 'Pure clean-roast clarity',
      baseVotes: 364,
      productSlug: 'roar-dam-bold',
      productNameVi: 'ROAR Đậm Bold',
      productNameEn: 'ROAR Bold',
    },
    optionB: {
      labelVi: 'Cà Phê Muối Kem Béo Mặn',
      labelEn: 'Salted Cream Coffee',
      subVi: 'Đậm cà phê hòa kem muối mịn',
      subEn: 'Rich roast meets velvety salted cream',
      baseVotes: 441,
      productSlug: 'ca-phe-muoi-chill',
      productNameVi: 'ROAR Cà Phê Muối Chill',
      productNameEn: 'ROAR Salted Coffee Chill',
    },
  },
  {
    id: 'espresso-vs-v60',
    questionVi: 'Nếu có 5 phút tự pha tại nhà, bạn chọn dụng cụ nào?',
    questionEn: 'With 5 minutes to brew at home, which gear do you reach for?',
    optionA: {
      labelVi: 'Máy Espresso 9 Bar',
      labelEn: '9-Bar Espresso Machine',
      subVi: 'Crema dày hổ phách · Pha Latte nhanh',
      subEn: 'Thick crema · Instant Latte base',
      baseVotes: 398,
      productSlug: 'roar-espresso-gold',
      productNameVi: 'ROAR Espresso Gold',
      productNameEn: 'ROAR Espresso Gold',
    },
    optionB: {
      labelVi: 'Pour-Over V60 / Phin Giấy',
      labelEn: 'Pour-Over V60 / Drip Bag',
      subVi: 'Thư giãn rót tay · Tách sạch trong',
      subEn: 'Mindful hand-pour · Clean cup',
      baseVotes: 317,
      productSlug: 'ca-phe-phin-giay-gu-viet-hop-10',
      productNameVi: 'Phin Giấy Gu Việt (10g)',
      productNameEn: 'Viet Classic Drip Bag (10g)',
    },
  },
  {
    id: 'medium-vs-dark',
    questionVi: 'Mức rang nào khiến bạn hài lòng nhất khi mở túi hạt?',
    questionEn: 'Which roast degree wins you over the moment you open the bag?',
    optionA: {
      labelVi: 'Rang Vừa Hài Hòa (Medium)',
      labelEn: 'Balanced Medium Roast',
      subVi: 'Giữ trọn hương hạt dẻ & hậu ngọt',
      subEn: 'Preserves hazelnut aroma & sweetness',
      baseVotes: 465,
      productSlug: 'ca-phe-rang-xay-hai-hoa-500g',
      productNameVi: 'ROAR Rang Xay Hài Hòa 500g',
      productNameEn: 'ROAR Balanced Ground 500g',
    },
    optionB: {
      labelVi: 'Rang Đậm Nội Lực (Medium-Dark)',
      labelEn: 'Bold Medium-Dark Roast',
      subVi: 'Dày sánh · Chịu sữa & đá cực tốt',
      subEn: 'Heavy body · Stands up to milk & ice',
      baseVotes: 409,
      productSlug: 'ca-phe-rang-xay-dam-500g',
      productNameVi: 'ROAR Rang Xay Đậm 500g',
      productNameEn: 'ROAR Bold Ground 500g',
    },
  },
];

const STORAGE_KEY = 'roar_daily_poll_votes_v1';

interface PollStorage {
  votes: Record<string, 'A' | 'B'>;
  totalPoints: number;
}

function loadPollStorage(): PollStorage {
  if (typeof window === 'undefined') return { votes: {}, totalPoints: 0 };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { votes: {}, totalPoints: 0 };
    const parsed = JSON.parse(raw);
    return {
      votes: parsed?.votes && typeof parsed.votes === 'object' ? parsed.votes : {},
      totalPoints: Number(parsed?.totalPoints || 0),
    };
  } catch {
    return { votes: {}, totalPoints: 0 };
  }
}

function getTodayPollIndex(): number {
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  return daySeed % DAILY_POLLS.length;
}

interface DailyCoffeePollCardProps {
  compact?: boolean;
}

export const DailyCoffeePollCard: React.FC<DailyCoffeePollCardProps> = ({ compact = false }) => {
  const { lang, t, localePath } = useI18n();
  const { showToast } = useStore();
  const isVi = lang === 'vi';

  const [pollOffset, setPollOffset] = useState(0);
  const [storeState, setStoreState] = useState<PollStorage>(() => loadPollStorage());

  const activePollIndex = (getTodayPollIndex() + pollOffset) % DAILY_POLLS.length;
  const poll = DAILY_POLLS[activePollIndex];
  const userChoice = storeState.votes[poll.id] || null;

  const stats = useMemo(() => {
    const countA = poll.optionA.baseVotes + (userChoice === 'A' ? 1 : 0);
    const countB = poll.optionB.baseVotes + (userChoice === 'B' ? 1 : 0);
    const total = countA + countB;
    const pctA = Math.round((countA / total) * 100);
    const pctB = 100 - pctA;
    return { countA, countB, total, pctA, pctB };
  }, [poll, userChoice]);

  const handleVote = (side: 'A' | 'B') => {
    if (userChoice) return;
    const next: PollStorage = {
      votes: { ...storeState.votes, [poll.id]: side },
      totalPoints: storeState.totalPoints + 15,
    };
    setStoreState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      const existingBeans = Number(window.localStorage.getItem('roar_bonus_beans_v1') || '0');
      window.localStorage.setItem('roar_bonus_beans_v1', String(existingBeans + 15));
    } catch {
      // ignore
    }
    showToast(
      t(
        'Cảm ơn bạn đã bình chọn! +15 ROAR Bean đã được ghi nhận hôm nay.',
        'Vote recorded! +15 ROAR Beans credited today.'
      )
    );
  };

  const pickedOption = userChoice === 'A' ? poll.optionA : userChoice === 'B' ? poll.optionB : null;
  const votedCount = Object.keys(storeState.votes).length;

  return (
    <section
      aria-labelledby="daily-coffee-poll-heading"
      className={`bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 ${
        compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
      } space-y-4`}
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              {t('Bình Chọn Gu Nhanh Mỗi Ngày', 'Daily Coffee Showdown')}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {t('+15 ROAR Bean / lượt', '+15 ROAR Beans / vote')}
            </span>
            {votedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-[#202020]/65 dark:text-[#F1EFEA]/70">
                  {t(`Đã chọn ${votedCount}/${DAILY_POLLS.length} kèo`, `${votedCount}/${DAILY_POLLS.length} voted`)}
                </span>
              </>
            )}
          </p>
          <h3
            id="daily-coffee-poll-heading"
            className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#F1EFEA] text-balance"
          >
            {isVi ? poll.questionVi : poll.questionEn}
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setPollOffset((o) => o + 1)}
          className="text-xs font-semibold text-[#202020]/65 dark:text-[#F1EFEA]/75 hover:text-[#00552B] dark:hover:text-[#C6A667] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{t('Xem kèo khác', 'Next Matchup')}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 2-Column 1-Tap Choice Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {([
          { side: 'A' as const, opt: poll.optionA, pct: stats.pctA, count: stats.countA },
          { side: 'B' as const, opt: poll.optionB, pct: stats.pctB, count: stats.countB },
        ]).map(({ side, opt, pct, count }) => {
          const picked = userChoice === side;
          return (
            <button
              key={side}
              type="button"
              disabled={Boolean(userChoice)}
              onClick={() => handleVote(side)}
              className={`relative overflow-hidden text-left rounded-xl border p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00552B] ${
                userChoice ? 'cursor-default' : 'cursor-pointer hover:border-[#00552B] dark:hover:border-[#C6A667]'
              } ${
                picked
                  ? 'border-[#00552B] dark:border-[#C6A667] bg-[#FAF7F0] dark:bg-[#0E1512]'
                  : 'border-[#202020]/12 dark:border-white/15 bg-[#FAF7F0]/55 dark:bg-[#0E1512]/55'
              }`}
            >
              {/* Animated Result Fill Bar */}
              {userChoice && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                    picked
                      ? 'bg-[#00552B]/14 dark:bg-[#C6A667]/18'
                      : 'bg-[#202020]/5 dark:bg-white/6'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}

              <div className="relative flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[#00552B] dark:text-[#C6A667]">
                      {side}.
                    </span>
                    <span className="text-sm font-bold text-[#202020] dark:text-[#F1EFEA]">
                      {isVi ? opt.labelVi : opt.labelEn}
                    </span>
                    {picked && <Check className="w-4 h-4 text-[#00552B] dark:text-[#C6A667] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#202020]/68 dark:text-[#F1EFEA]/72">
                    {isVi ? opt.subVi : opt.subEn}
                  </p>
                </div>

                {userChoice ? (
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <p className="text-lg font-bold text-[#00552B] dark:text-[#C6A667] leading-none">
                      {pct}%
                    </p>
                    <p className="text-[11px] text-[#202020]/55 dark:text-[#F1EFEA]/60 mt-1">
                      {count.toLocaleString()}
                    </p>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667] shrink-0 pt-0.5">
                    {t('Chọn', 'Vote')}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Post-Vote Match Recommendation */}
      {pickedOption ? (
        <div className="pt-3 border-t border-[#202020]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-[#202020]/75 dark:text-[#F1EFEA]/80">
            <span className="font-mono tabular-nums font-semibold text-[#202020] dark:text-[#F1EFEA]">
              {stats.total.toLocaleString()} {t('lượt bình chọn', 'votes')}
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {t('Gợi ý hợp gu bạn vừa chọn:', 'Matched to your vote:')}{' '}
              <strong className="text-[#00552B] dark:text-[#C6A667]">
                {isVi ? pickedOption.productNameVi : pickedOption.productNameEn}
              </strong>
            </span>
          </p>
          <Link
            to={localePath(`/product/${pickedOption.productSlug}`)}
            className="font-semibold text-[#00552B] dark:text-[#C6A667] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>{t('Thử ngay dòng này', 'Explore This Coffee')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <p className="text-[11px] text-[#202020]/58 dark:text-[#F1EFEA]/62">
          {t(
            'Chạm chọn 1 trong 2 gu bên trên để xem tỷ lệ cộng đồng ROAR COFFEE và nhận +15 ROAR Bean ngay.',
            'Tap either side to reveal live community results and earn +15 ROAR Beans instantly.'
          )}
        </p>
      )}
    </section>
  );
};
