import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, CheckCircle2, ShoppingBag, Star, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useStore } from '../context/StoreContext';
import { MemberAvatar } from './MemberAvatar';
import { CommunityMemberProfileModal } from './CommunityMemberModal';
import { MediaImage } from './MediaImage';

interface WallReviewItem {
  id: number;
  userId: number | null;
  authorName: string;
  authorAvatarUrl: string;
  authorTier: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  photoUrl: string;
  brewMethod: string;
  scores: {
    body: number;
    acidity: number;
    aroma: number;
    sweetness: number;
  };
  createdAt: string;
  product: {
    productId: number;
    slug: string;
    sku: string;
    nameVi: string;
    nameEn: string;
    variantLabel: string;
    priceVnd: number;
    priceUsd: number;
    imageKey: string;
    category: any;
  };
}

export const VerifiedPhotoReviewWall: React.FC = () => {
  const { lang, t, localePath } = useI18n();
  const { apiFetch, addToCart, setCartOpen, formatPrice, showToast } = useStore();
  const [reviews, setReviews] = useState<WallReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'photo' | 'verified'>('all');
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [profileMemberId, setProfileMemberId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch('/api/community/photo-reviews?limit=30')
      .then((res) => (res.ok ? res.json() : { reviews: [] }))
      .then((data) => setReviews(Array.isArray(data.reviews) ? data.reviews : []))
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (filterMode === 'photo') return reviews.filter((r) => Boolean(r.photoUrl));
    if (filterMode === 'verified') return reviews.filter((r) => r.verifiedPurchase);
    return reviews;
  }, [reviews, filterMode]);

  const photoCount = useMemo(() => reviews.filter((r) => Boolean(r.photoUrl)).length, [reviews]);
  const verifiedCount = useMemo(() => reviews.filter((r) => r.verifiedPurchase).length, [reviews]);

  const handleQuickBuy = (item: WallReviewItem) => {
    const p = item.product;
    addToCart({
      productId: p.productId,
      slug: p.slug,
      sku: p.sku,
      nameVi: p.nameVi,
      nameEn: p.nameEn,
      variantLabel: p.variantLabel,
      unitPriceVnd: p.priceVnd,
      unitPriceUsd: p.priceUsd,
      category: p.category,
      quantity: 1,
      imageKey: p.imageKey,
    });
    showToast(t(`Đã thêm ${p.nameVi} vào giỏ hàng!`, `Added ${p.nameEn} to cart!`));
    setCartOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-semibold text-[#00552B] dark:text-[#C6A667]">
            {t('Tường Đánh Giá Ảnh Thật · Thưởng +30 điểm ROAR khi gửi ảnh', 'Verified Photo Review Wall · +30 ROAR Pts per Photo Review')}
          </p>
          <h2 className="text-xl sm:text-2xl font-bold text-[#202020] dark:text-[#F1EFEA]">
            {t('Khách Hàng Nói Gì Về Cà Phê & Hạt Dinh Dưỡng ROAR', 'Real Customer Photos & Tasting Reviews')}
          </h2>
          <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65 leading-relaxed">
            {t(
              'Mọi đánh giá có ảnh thực tế được xác thực từ đơn hàng và tặng ngay +30 điểm ROAR tự động. Nhấn vào sản phẩm để đặt mua giống khách đã trải nghiệm.',
              'Verified buyer photo reviews earn +30 ROAR points automatically. Add any reviewed product straight to your bag.'
            )}
          </p>
        </div>

        <Link
          to={localePath('/shop')}
          className="px-4 py-2.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Camera className="w-4 h-4" />
          <span>{t('Chọn sản phẩm để viết đánh giá (+30đ)', 'Review a Product (+30 pts)')}</span>
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'all' as const, label: `${t('Tất cả', 'All')} (${reviews.length})` },
          { id: 'photo' as const, label: `${t('Có ảnh thật', 'With Photos')} (${photoCount})` },
          { id: 'verified' as const, label: `${t('Đã mua hàng', 'Verified Buyers')} (${verifiedCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterMode(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              filterMode === tab.id
                ? 'bg-[#00552B] text-white'
                : 'bg-white dark:bg-[#16221C] border border-[#202020]/10 dark:border-white/10 text-[#202020]/75 dark:text-[#F1EFEA]/75 hover:border-[#00552B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#202020]/60 dark:text-[#F1EFEA]/60">
          {t('Đang tải đánh giá thực tế...', 'Loading verified reviews...')}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#202020] dark:text-[#F1EFEA]">
            {t('Chưa có đánh giá nào khớp bộ lọc này.', 'No reviews match this filter yet.')}
          </p>
          <p className="text-xs text-[#202020]/65 dark:text-[#F1EFEA]/65">
            {t('Hãy vào trang sản phẩm bạn đã thưởng thức và gửi bức ảnh đầu tiên để nhận +30 điểm ROAR!', 'Visit any product page you enjoyed and share the first photo review for +30 ROAR points!')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((rev) => (
            <article
              key={rev.id}
              className="bg-white dark:bg-[#16221C] rounded-2xl border border-[#202020]/10 dark:border-white/10 overflow-hidden flex flex-col justify-between"
            >
              <div>
                {rev.photoUrl ? (
                  <button
                    type="button"
                    onClick={() => setLightboxImg(rev.photoUrl)}
                    className="block w-full aspect-[4/3] bg-[#0B120E] overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={rev.photoUrl}
                      alt={rev.product.nameVi}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                    />
                  </button>
                ) : (
                  <div className="aspect-[16/9] bg-[#F8F5EF] dark:bg-[#0E1512] overflow-hidden">
                    <MediaImage
                      imageKey={rev.product.imageKey}
                      alt={rev.product.nameVi}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar
                        name={rev.authorName}
                        avatarUrl={rev.authorAvatarUrl}
                        size="sm"
                        onClick={rev.userId ? () => setProfileMemberId(rev.userId) : undefined}
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          disabled={!rev.userId}
                          onClick={() => rev.userId && setProfileMemberId(rev.userId)}
                          className={`text-xs font-bold text-[#202020] dark:text-[#F1EFEA] truncate block text-left ${
                            rev.userId ? 'hover:text-[#00552B] dark:hover:text-[#C6A667] cursor-pointer' : ''
                          }`}
                        >
                          {rev.authorName}
                        </button>
                        <p className="text-[11px] text-[#202020]/60 dark:text-[#F1EFEA]/60 flex items-center gap-1">
                          {rev.verifiedPurchase && (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-[#00552B] dark:text-[#C6A667] shrink-0" />
                              <span>{t('Đã mua hàng', 'Verified')}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{rev.brewMethod || rev.authorTier}</span>
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-mono font-bold shrink-0 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>{rev.rating}.0</span>
                    </div>
                  </div>

                  <p className="text-sm text-[#202020]/85 dark:text-[#F1EFEA]/85 leading-relaxed">
                    {rev.comment}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[#202020]/60 dark:text-[#F1EFEA]/60 tabular-nums">
                    <span>Body {rev.scores.body}/5</span>
                    <span aria-hidden="true">·</span>
                    <span>Aroma {rev.scores.aroma}/5</span>
                    <span aria-hidden="true">·</span>
                    <span>Sweet {rev.scores.sweetness}/5</span>
                  </div>
                </div>
              </div>

              <div className="px-4 sm:px-5 py-3.5 border-t border-[#202020]/8 dark:border-white/10 flex items-center justify-between gap-2">
                <Link
                  to={localePath(`/product/${rev.product.slug}`)}
                  className="min-w-0 flex-1 group"
                >
                  <p className="text-xs font-bold text-[#202020] dark:text-[#F1EFEA] group-hover:text-[#00552B] dark:group-hover:text-[#C6A667] truncate">
                    {lang === 'en' ? rev.product.nameEn : rev.product.nameVi}
                  </p>
                  <p className="text-[11px] font-mono font-semibold text-[#00552B] dark:text-[#C6A667] tabular-nums">
                    {formatPrice(rev.product.priceVnd, rev.product.priceUsd)}
                  </p>
                </Link>
                <button
                  type="button"
                  onClick={() => handleQuickBuy(rev)}
                  className="px-3 py-1.5 rounded-lg bg-[#00552B] hover:bg-[#003D25] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{t('Mua ngay', 'Add')}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {lightboxImg && (
        <div
          className="fixed inset-0 z-[95] bg-black/80 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label={t('Đóng ảnh', 'Close image')}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImg}
            alt="Customer review"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[86vh] rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <CommunityMemberProfileModal
        memberId={profileMemberId}
        onClose={() => setProfileMemberId(null)}
      />
    </div>
  );
};
