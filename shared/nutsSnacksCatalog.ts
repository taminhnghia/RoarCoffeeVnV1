export const NUTS_SNACKS_CATEGORY_KEY = 'nuts_snacks_cacao' as const;
export const NUTS_SNACKS_CATEGORY_SLUG = 'hat-do-an-nhe-cacao' as const;

export const NUTS_SNACKS_CATEGORY_META = {
  key: NUTS_SNACKS_CATEGORY_KEY,
  slug: NUTS_SNACKS_CATEGORY_SLUG,
  nameVi: 'Hạt, Đồ ăn nhẹ & Cacao',
  nameEn: 'Nuts, Snacks & Cacao',
  route: `/coffee/${NUTS_SNACKS_CATEGORY_SLUG}`,
} as const;

export type NutsSnacksGroupKey = 'hat' | 'trai_cay_say' | 'granola_banh_hat' | 'cacao_pha_che';

export interface NutsSnacksGroupMeta {
  key: NutsSnacksGroupKey;
  subCategoryVi: string;
  labelVi: string;
  labelEn: string;
}

export const NUTS_SNACKS_GROUPS: NutsSnacksGroupMeta[] = [
  { key: 'hat', subCategoryVi: 'Hạt', labelVi: 'Hạt', labelEn: 'Nuts' },
  { key: 'trai_cay_say', subCategoryVi: 'Trái cây sấy', labelVi: 'Trái cây sấy', labelEn: 'Dried Fruit' },
  {
    key: 'granola_banh_hat',
    subCategoryVi: 'Granola & Bánh hạt',
    labelVi: 'Granola & Bánh hạt',
    labelEn: 'Granola & Nut Snacks',
  },
  {
    key: 'cacao_pha_che',
    subCategoryVi: 'Cacao pha chế',
    labelVi: 'Cacao pha chế',
    labelEn: 'Cacao Powder',
  },
];

export const NUTS_SNACKS_PRIORITY_SKUS = [
  'ROAR-HT-DM',
  'ROAR-HT-DN',
  'ROAR-HT-MV23',
  'ROAR-HT-MX5',
] as const;

export const NUTS_SNACKS_CROSS_SELL_SKUS = [
  'ROAR-HT-DM',
  'ROAR-HT-DN',
  'ROAR-HT-MX5',
] as const;

export type VariantSellingStatus = 'active' | 'out_of_stock' | 'pending_stock' | 'draft';

export interface CatalogVariantRecord {
  id: string;
  sku: string;
  label: string;
  labelEn: string;
  weightGrams: number;
  packCount?: number;
  unitWeightGrams?: number;
  packagingType: 'bag' | 'box_packs';
  packagingLabelVi: string;
  packagingLabelEn: string;
  priceVnd: number;
  priceUsd: number;
  inventory: number;
  status: VariantSellingStatus;
  imageKey?: string;
  grossWeightNoteVi?: string;
  grossWeightNoteEn?: string;
  costVnd?: number;
}

export interface NutsSnacksSeedProduct {
  sortOrder: number;
  sku: string;
  slug: string;
  groupKey: NutsSnacksGroupKey;
  subCategory: string;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  sizeGrade?: string;
  shellNoteVi?: string;
  shellNoteEn?: string;
  imageKey: string;
  hasRealProductPhoto: boolean;
  featured: number;
  variants: CatalogVariantRecord[];
}

const DEFAULT_USD_RATE = 25930;

function toUsd(vnd: number): number {
  return Math.round((vnd / DEFAULT_USD_RATE) * 100) / 100;
}

interface RawBagVariantInput {
  suffix: string;
  weightGrams: number;
  priceVnd: number;
  inventory: number;
  status: VariantSellingStatus;
  imageKey?: string;
  grossWeightNoteVi?: string;
  grossWeightNoteEn?: string;
}

function makeBagVariant(baseSku: string, input: RawBagVariantInput): CatalogVariantRecord {
  const sku = `${baseSku}-${input.suffix}`;
  return {
    id: `var-${sku.toLowerCase()}`,
    sku,
    label: `Túi ${input.weightGrams} g`,
    labelEn: `${input.weightGrams} g Bag`,
    weightGrams: input.weightGrams,
    packagingType: 'bag',
    packagingLabelVi: `Túi ${input.weightGrams} g`,
    packagingLabelEn: `${input.weightGrams} g Bag`,
    priceVnd: input.priceVnd,
    priceUsd: toUsd(input.priceVnd),
    inventory: input.inventory,
    status: input.status,
    imageKey: input.imageKey || '',
    grossWeightNoteVi: input.grossWeightNoteVi || '',
    grossWeightNoteEn: input.grossWeightNoteEn || '',
  };
}

const SHELL_NOTE_VI = 'Khối lượng gồm vỏ';
const SHELL_NOTE_EN = 'Weight includes shell';
const SKIN_ON_NOTE_VI = 'Còn vỏ lụa';
const SKIN_ON_NOTE_EN = 'Skin-on';

export const NUTS_SNACKS_CATALOG: NutsSnacksSeedProduct[] = [
  // 1. Priority #1
  {
    sortOrder: 1,
    sku: 'ROAR-HT-DM',
    slug: 'dieu-rang-muoi-vo-lua',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Điều rang muối vỏ lụa',
    nameEn: 'Salted Skin-on Cashews',
    subtitleVi: 'Rang muối khô còn vỏ lụa giòn rụm · Túi 250 g & 500 g ROAR COFFEE®',
    subtitleEn: 'Dry-roasted salted skin-on cashews · 250 g & 500 g ROAR COFFEE® bags',
    descriptionVi:
      'Điều rang muối còn vỏ lụa tuyển chọn, rang muối khô kiểm soát nhiệt giữ trọn vị ngọt bùi và độ giòn rụm tự nhiên — lựa chọn chủ lực dùng kèm Phin & Espresso ROAR.',
    descriptionEn:
      'Signature dry-roasted salted skin-on cashews that lock in natural crunch and creamy sweetness — crafted to elevate ROAR Phin and Espresso.',
    shellNoteVi: SKIN_ON_NOTE_VI,
    shellNoteEn: SKIN_ON_NOTE_EN,
    imageKey: 'roar_brand_cashew_pouch',
    hasRealProductPhoto: true,
    featured: 1,
    variants: [
      makeBagVariant('ROAR-HT-DM', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 105000,
        inventory: 36,
        status: 'active',
        grossWeightNoteVi: SKIN_ON_NOTE_VI,
        grossWeightNoteEn: SKIN_ON_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-DM', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 185000,
        inventory: 24,
        status: 'active',
        grossWeightNoteVi: SKIN_ON_NOTE_VI,
        grossWeightNoteEn: SKIN_ON_NOTE_EN,
      }),
    ],
  },
  // 2. Priority #2
  {
    sortOrder: 2,
    sku: 'ROAR-HT-DN',
    slug: 'dieu-nguyen-vi-tach-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Điều nguyên vị tách vỏ',
    nameEn: 'Plain Cashew Kernels',
    subtitleVi: '100% nhân điều sấy mộc không muối · Túi 250 g & 500 g ROAR COFFEE®',
    subtitleEn: '100% pure unsalted cashew kernels · 250 g & 500 g ROAR COFFEE® bags',
    descriptionVi:
      'Nhân điều trắng sữa nguyên vị đã tách sạch vỏ lụa, không muối không phụ gia — lý tưởng ăn liền Eat Clean, cho mẹ bầu, trẻ nhỏ và xay sữa hạt điều béo mịn.',
    descriptionEn:
      'Cleanly peeled unsalted cashew kernels with zero additives — ideal for clean snacking, family wellness, and silky homemade cashew milk.',
    imageKey: 'roar_brand_cashew_pouch',
    hasRealProductPhoto: true,
    featured: 1,
    variants: [
      makeBagVariant('ROAR-HT-DN', { suffix: '250G', weightGrams: 250, priceVnd: 109000, inventory: 32, status: 'active' }),
      makeBagVariant('ROAR-HT-DN', { suffix: '500G', weightGrams: 500, priceVnd: 199000, inventory: 20, status: 'active' }),
    ],
  },
  // 3. Priority #3
  {
    sortOrder: 3,
    sku: 'ROAR-HT-MV23',
    slug: 'mac-ca-nut-vo-size-23-26',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Mắc ca nứt vỏ size 23–26',
    nameEn: 'Cracked In-shell Macadamias, Size 23–26',
    subtitleVi: 'Phân hạng Size 23–26 · Béo kem Omega-9 · Khối lượng gồm vỏ',
    subtitleEn: 'Size 23–26 grade · Buttery Omega-9 · Weight includes shell',
    descriptionVi:
      'Mắc ca nứt vỏ chuẩn Size 23–26 sấy chín đều sâu vào lõi, dễ tách vỏ, nhân trắng ngà giòn xốp béo vị bơ sữa tự nhiên. Niêm yết rõ khối lượng gồm vỏ.',
    descriptionEn:
      'Cracked in-shell macadamias graded Size 23–26 with effortless cracking and buttery ivory kernels rich in Omega-9. Weight includes shell.',
    sizeGrade: 'Size 23–26',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_macadamia_pouch',
    hasRealProductPhoto: true,
    featured: 1,
    variants: [
      makeBagVariant('ROAR-HT-MV23', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 79000,
        inventory: 28,
        status: 'active',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-MV23', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 149000,
        inventory: 18,
        status: 'active',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 4. Priority #4
  {
    sortOrder: 4,
    sku: 'ROAR-HT-MX5',
    slug: 'hat-hon-hop-5-loai',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Hạt hỗn hợp 5 loại',
    nameEn: 'Five-Nut & Seed Mix',
    subtitleVi: 'Điều · Hạnh nhân · Óc chó · Mắc ca · Bí xanh · Sấy mộc không muối',
    subtitleEn: 'Cashew · Almond · Walnut · Macadamia · Pepita · Unsalted dry roast',
    descriptionVi:
      'Phối trộn cân bằng 5 loại nhân hạt cao cấp đã tách vỏ ăn liền, giàu Omega-3, Vitamin E, Kẽm và đạm thực vật — nguồn năng lượng sạch hoàn hảo bên ly cà phê ROAR.',
    descriptionEn:
      'Balanced shelled blend of five premium nuts and seeds delivering Omega-3, Vitamin E, zinc, and clean plant protein alongside ROAR Coffee.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 1,
    variants: [
      makeBagVariant('ROAR-HT-MX5', { suffix: '250G', weightGrams: 250, priceVnd: 119000, inventory: 30, status: 'active' }),
      makeBagVariant('ROAR-HT-MX5', { suffix: '500G', weightGrams: 500, priceVnd: 219000, inventory: 22, status: 'active' }),
    ],
  },
  // 5
  {
    sortOrder: 5,
    sku: 'ROAR-HT-DB',
    slug: 'dieu-nhan-be-nguyen-vi',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Điều nhân bể nguyên vị',
    nameEn: 'Plain Cashew Pieces',
    subtitleVi: '100% nhân điều bể không muối · Tối ưu làm sữa hạt & làm bánh',
    subtitleEn: '100% unsalted cashew pieces · Smart value for nut milk & baking',
    descriptionVi:
      'Nhân điều bể nguyên vị tách sạch vỏ lụa, giữ trọn độ béo ngọt tự nhiên với chi phí tiết kiệm ~30% — chuyên dụng nấu sữa hạt, làm bơ điều và bánh nướng.',
    descriptionEn:
      'Plain peeled cashew pieces delivering full cashew nutrition at ~30% smarter value for daily nut milk, nut butter, and baking.',
    imageKey: 'roar_brand_cashew_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-DB', { suffix: '250G', weightGrams: 250, priceVnd: 79000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-DB', { suffix: '500G', weightGrams: 500, priceVnd: 139000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 6 (Variant 1 active, Variant 2 out_of_stock to demonstrate independent per-variant stock locking)
  {
    sortOrder: 6,
    sku: 'ROAR-HT-MV28',
    slug: 'mac-ca-nut-vo-size-28-32',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Mắc ca nứt vỏ size 28–32',
    nameEn: 'Cracked In-shell Macadamias, Size 28–32',
    subtitleVi: 'Phân hạng Cỡ Đại Size 28–32 · Chuẩn biếu tặng · Khối lượng gồm vỏ',
    subtitleEn: 'Jumbo Reserve Size 28–32 · Gifting grade · Weight includes shell',
    descriptionVi:
      'Mắc ca nứt vỏ cỡ đại Size 28–32 tuyển chọn số lượng giới hạn, viên nhân to tròn béo ngậy đậm đà, sấy chậm đa tầng. Niêm yết rõ khối lượng gồm vỏ.',
    descriptionEn:
      'Jumbo Size 28–32 cracked in-shell macadamias with impressively plump, slow-dried buttery kernels ideal for VIP hosting and gifting. Weight includes shell.',
    sizeGrade: 'Size 28–32',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_macadamia_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-MV28', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 99000,
        inventory: 18,
        status: 'active',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-MV28', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 179000,
        inventory: 0,
        status: 'out_of_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 7
  {
    sortOrder: 7,
    sku: 'ROAR-HT-MN23',
    slug: 'nhan-mac-ca-size-23-26',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Nhân mắc ca size 23–26',
    nameEn: 'Macadamia Kernels, Size 23–26',
    subtitleVi: '100% nhân tách vỏ sẵn · Size 23–26 · Keto & Sữa hạt tức thì',
    subtitleEn: '100% shelled kernels · Size 23–26 · Instant Keto & nut milk',
    descriptionVi:
      '100% nhân mắc ca nguyên hạt chuẩn Size 23–26 đã tách sạch vỏ cứng, mở túi thưởng thức ngay vị bơ kem béo tan giàu Omega-9 & Omega-7.',
    descriptionEn:
      '100% edible shelled Size 23–26 macadamia kernels ready to enjoy immediately — crisp, creamy, and naturally Keto-friendly.',
    sizeGrade: 'Size 23–26',
    imageKey: 'roar_brand_macadamia_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-MN23', { suffix: '150G', weightGrams: 150, priceVnd: 109000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-MN23', { suffix: '300G', weightGrams: 300, priceVnd: 199000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 8
  {
    sortOrder: 8,
    sku: 'ROAR-HT-MN28',
    slug: 'nhan-mac-ca-size-28-32',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Nhân mắc ca size 28–32',
    nameEn: 'Macadamia Kernels, Size 28–32',
    subtitleVi: '100% nhân cỡ đại tách vỏ · Size 28–32 · Tuyển chọn thượng hạng',
    subtitleEn: '100% jumbo shelled kernels · Size 28–32 · Reserve selection',
    descriptionVi:
      'Tuyển chọn đỉnh cao 100% nhân mắc ca cỡ đại Size 28–32 trắng ngà tròn mẩy, sấy mộc không muối — xứng tầm tiếp khách VIP và quà tặng sức khỏe cao cấp.',
    descriptionEn:
      'Apex jumbo Size 28–32 whole shelled macadamia kernels, unsalted and irresistibly creamy for executive hospitality and luxury gifting.',
    sizeGrade: 'Size 28–32',
    imageKey: 'roar_brand_macadamia_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-MN28', { suffix: '150G', weightGrams: 150, priceVnd: 129000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-MN28', { suffix: '300G', weightGrams: 300, priceVnd: 239000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 9
  {
    sortOrder: 9,
    sku: 'ROAR-HT-HS',
    slug: 'hanh-nhan-say-moc-tach-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Hạnh nhân sấy mộc tách vỏ',
    nameEn: 'Plain Dried Almond Kernels',
    subtitleVi: 'Sấy mộc không muối · Giàu Vitamin E, Canxi & 6,3 g Đạm/30 g',
    subtitleEn: 'Plain dry-roasted · Rich in Vitamin E, Calcium & 6.3 g Protein',
    descriptionVi:
      'Hạnh nhân tách vỏ sấy mộc giòn đanh không muối, không dầu chiên — giữ trọn lớp vỏ lụa giàu chất chống oxy hóa, lý tưởng ăn liền Eat Clean và làm sữa hạnh nhân.',
    descriptionEn:
      'Crisp unsalted dry-roasted almond kernels retaining antioxidant-rich natural skins — perfect for clean snacking and homemade almond milk.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-HS', { suffix: '250G', weightGrams: 250, priceVnd: 109000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-HS', { suffix: '500G', weightGrams: 500, priceVnd: 199000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 10
  {
    sortOrder: 10,
    sku: 'ROAR-HT-HB',
    slug: 'hanh-nhan-rang-bo-con-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Hạnh nhân rang bơ còn vỏ',
    nameEn: 'Butter-Roasted In-shell Almonds',
    subtitleVi: 'Vỏ mỏng tách tay dễ dàng · Hương bơ thơm dịu · Khối lượng gồm vỏ',
    subtitleEn: 'Easy paper-shell · Fragrant butter roast · Weight includes shell',
    descriptionVi:
      'Hạnh nhân vỏ mỏng rang bơ thơm lừng dễ tách nhẹ bằng tay, vị béo mặn ngọt hài hòa không ngấy dầu — món nhâm nhi cuốn hút bên ly Cà phê Sữa Đá. Khối lượng gồm vỏ.',
    descriptionEn:
      'Paper-shell almonds gently butter-roasted for effortless finger cracking and crowd-pleasing savory-sweet aroma. Weight includes shell.',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-HB', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 75000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-HB', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 135000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 11
  {
    sortOrder: 11,
    sku: 'ROAR-HT-ONV',
    slug: 'nhan-oc-cho-vang',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Nhân óc chó vàng',
    nameEn: 'Golden Walnut Kernels',
    subtitleVi: '100% nhân tách vỏ · Giàu Omega-3 ALA (~2,5 g/30 g) · Vị bùi ít chát',
    subtitleEn: '100% shelled halves · Plant Omega-3 (~2.5 g/30 g) · Mild taste',
    descriptionVi:
      'Nhân óc chó vàng sáng tách vỏ sạch, sấy chín nhiệt thấp bảo toàn Omega-3 ALA thực vật tốt cho trí não, tim mạch và mẹ bầu — ăn liền êm vị hoặc nấu sữa hạt.',
    descriptionEn:
      'Bright golden walnut halves gently low-heat dried to protect ~2.5 g plant Omega-3 ALA per serving — mild enough for direct snacking or walnut milk.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-ONV', { suffix: '250G', weightGrams: 250, priceVnd: 95000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-ONV', { suffix: '500G', weightGrams: 500, priceVnd: 169000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 12
  {
    sortOrder: 12,
    sku: 'ROAR-HT-OND',
    slug: 'nhan-oc-cho-do',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Nhân óc chó đỏ',
    nameEn: 'Red Walnut Kernels',
    subtitleVi: 'Giống đỏ ruby quý hiếm · Béo mượt ít chát · Giàu Omega-3 & Anthocyanin',
    subtitleEn: 'Rare ruby cultivar · Creamier & smoother · Omega-3 & Anthocyanins',
    descriptionVi:
      'Nhân óc chó đỏ tách vỏ với lớp áo đỏ ruby tự nhiên giàu chất chống oxy hóa Anthocyanin và Omega-3, vị bơ béo mượt gần như không chát — ăn liền cực ngon.',
    descriptionEn:
      'Specialty shelled red walnuts with antioxidant-rich ruby skin, elevated plant Omega-3, and an unusually smooth, low-astringency buttery bite.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-OND', { suffix: '250G', weightGrams: 250, priceVnd: 119000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-OND', { suffix: '500G', weightGrams: 500, priceVnd: 219000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 13
  {
    sortOrder: 13,
    sku: 'ROAR-HT-OVV',
    slug: 'oc-cho-vang-nguyen-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Óc chó vàng nguyên vỏ',
    nameEn: 'In-shell Golden Walnuts',
    subtitleVi: 'Khóa tươi Omega-3 tự nhiên · Kinh tế trữ lâu · Khối lượng gồm vỏ',
    subtitleEn: 'Naturally sealed Omega-3 · Pantry value · Weight includes shell',
    descriptionVi:
      'Óc chó vàng nguyên vỏ sấy khô tự nhiên không tẩy trắng, giữ nhân tươi giòn vẹn nguyên tinh dầu Omega-3 đến tận khoảnh khắc tách vỏ. Khối lượng gồm vỏ.',
    descriptionEn:
      'Unbleached in-shell golden walnuts naturally protecting delicate Omega-3 oils until cracked fresh. Weight includes shell.',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-OVV', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 59000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-OVV', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 99000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 14
  {
    sortOrder: 14,
    sku: 'ROAR-HT-OVD',
    slug: 'oc-cho-do-nguyen-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Óc chó đỏ nguyên vỏ',
    nameEn: 'In-shell Red Walnuts',
    subtitleVi: 'Giống đỏ ruby nguyên vỏ · Khóa tươi Omega-3 · Khối lượng gồm vỏ',
    subtitleEn: 'Protected ruby kernels · Fresh Omega-3 · Weight includes shell',
    descriptionVi:
      'Óc chó đỏ nguyên vỏ không tẩy trắng bảo vệ trọn vẹn lớp áo đỏ ruby giàu Anthocyanin và nhân béo mượt không chát đến lúc tách ăn. Khối lượng gồm vỏ.',
    descriptionEn:
      'Unbleached in-shell red walnuts locking in smooth ruby kernels, Omega-3, and natural antioxidants until cracked. Weight includes shell.',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-OVD', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 75000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-OVD', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 129000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 15
  {
    sortOrder: 15,
    sku: 'ROAR-HT-BX',
    slug: 'nhan-bi-xanh',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Nhân bí xanh',
    nameEn: 'Pumpkin Seed Kernels',
    subtitleVi: 'Sấy mộc xanh ngọc · ~9 g Đạm thực vật/30 g · Giàu Kẽm & Magiê',
    subtitleEn: 'Emerald dry-roasted · ~9 g Plant Protein/30 g · Zinc & Magnesium',
    descriptionVi:
      'Nhân bí xanh sấy mộc giòn thanh không muối — dẫn đầu mật độ đạm thực vật (~9 g/30 g), giàu Kẽm & Magiê hỗ trợ miễn dịch, ăn liền hoặc rắc salad, súp, granola.',
    descriptionEn:
      'Plump emerald hulless pumpkin seeds dry-roasted unsalted — ~9 g plant protein plus zinc and magnesium for clean snacking, salads, and bowls.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-BX', { suffix: '250G', weightGrams: 250, priceVnd: 69000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-BX', { suffix: '500G', weightGrams: 500, priceVnd: 129000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 16
  {
    sortOrder: 16,
    sku: 'ROAR-HT-DC',
    slug: 'hat-de-cuoi-con-vo',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Hạt dẻ cười còn vỏ',
    nameEn: 'In-shell Pistachios',
    subtitleVi: 'Vỏ nứt tự nhiên không tẩy trắng · Nhân xanh mẩy · Khối lượng gồm vỏ',
    subtitleEn: 'Unbleached natural split · Emerald kernels · Weight includes shell',
    descriptionVi:
      'Hạt dẻ cười nguyên vỏ màu ngà tự nhiên không tẩy trắng, nhân xanh lục bảo béo thơm giàu Lutein & Kali — chuẩn khay tiếp khách VIP & Espresso. Khối lượng gồm vỏ.',
    descriptionEn:
      'Unbleached naturally split pistachios cradling vibrant emerald kernels rich in lutein and potassium — timeless café hospitality. Weight includes shell.',
    shellNoteVi: SHELL_NOTE_VI,
    shellNoteEn: SHELL_NOTE_EN,
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-DC', {
        suffix: '250G',
        weightGrams: 250,
        priceVnd: 169000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
      makeBagVariant('ROAR-HT-DC', {
        suffix: '500G',
        weightGrams: 500,
        priceVnd: 329000,
        inventory: 0,
        status: 'pending_stock',
        grossWeightNoteVi: SHELL_NOTE_VI,
        grossWeightNoteEn: SHELL_NOTE_EN,
      }),
    ],
  },
  // 17
  {
    sortOrder: 17,
    sku: 'ROAR-HT-KN',
    slug: 'hat-ko-nia',
    groupKey: 'hat',
    subCategory: 'Hạt',
    nameVi: 'Hạt Kơ nia',
    nameEn: 'Kơ Nia Nuts',
    subtitleVi: 'Đặc sản rừng đại ngàn Tây Nguyên · Rang mộc béo bùi độc bản',
    subtitleEn: 'Wild Central Highlands specialty · Unique buttery forest roast',
    descriptionVi:
      'Hạt Kơ nia bản địa Tây Nguyên tách vỏ thủ công và rang mộc chín tới — hương vị béo bùi giao thoa giữa mắc ca và hạt dẻ rừng, đồng điệu hoàn mỹ cùng cà phê Phin ROAR.',
    descriptionEn:
      'Rare wild-harvested Central Highlands Kơ Nia nuts, hand-shelled and dry-roasted to reveal rich macadamia-chestnut warmth tailored for Highland Phin coffee.',
    imageKey: 'roar_brand_mixed_nuts_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-HT-KN', { suffix: '250G', weightGrams: 250, priceVnd: 79000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-HT-KN', { suffix: '500G', weightGrams: 500, priceVnd: 149000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 18
  {
    sortOrder: 18,
    sku: 'ROAR-TS-XD',
    slug: 'xoai-say-deo',
    groupKey: 'trai_cay_say',
    subCategory: 'Trái cây sấy',
    nameVi: 'Xoài sấy dẻo',
    nameEn: 'Soft Dried Mango',
    subtitleVi: 'Sấy dẻo nhiệt thấp mềm mọng · Chua ngọt nhiệt đới · 0 g chất béo',
    subtitleEn: 'Low-heat soft dried mango · Tropical sweet-tangy chew · 0 g fat',
    descriptionVi:
      'Xoài chín vàng sấy dẻo nhiệt thấp giữ trọn sắc cam óng, kết cấu mềm dẻo mọng thịt và vị chua ngọt thanh tao — làm bừng sáng hương hoa quả khi dùng cùng Cold Brew & Arabica.',
    descriptionEn:
      'Tree-ripened Vietnamese mango gently low-heat dried for a tender golden chew and crisp tropical acidity — pairs brilliantly with Cold Brew and Arabica.',
    imageKey: 'roar_brand_dried_fruit_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-TS-XD', { suffix: '150G', weightGrams: 150, priceVnd: 49000, inventory: 25, status: 'active' }),
      makeBagVariant('ROAR-TS-XD', { suffix: '500G', weightGrams: 500, priceVnd: 139000, inventory: 15, status: 'active' }),
    ],
  },
  // 19
  {
    sortOrder: 19,
    sku: 'ROAR-TS-NV',
    slug: 'nho-vang-say-kho',
    groupKey: 'trai_cay_say',
    subCategory: 'Trái cây sấy',
    nameVi: 'Nho vàng sấy khô',
    nameEn: 'Golden Raisins',
    subtitleVi: 'Nho vàng không hạt mọng dẻo · Ngọt mật tự nhiên · Chuẩn mix hạt',
    subtitleEn: 'Plump seedless golden raisins · Natural honeyed sweetness',
    descriptionVi:
      'Nho vàng sấy khô không hạt quả mọng dẻo màu hổ phách, vị ngọt mật thanh tao — mảnh ghép hoàn hảo cho Trail Mix cùng hạt sấy mộc, Granola và bánh nướng.',
    descriptionEn:
      'Plump amber seedless golden raisins with gentle honeyed fruit sweetness — the ideal partner for unsalted roasted nuts, Granola, and baking.',
    imageKey: 'roar_brand_dried_fruit_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-TS-NV', { suffix: '200G', weightGrams: 200, priceVnd: 35000, inventory: 0, status: 'pending_stock' }),
      makeBagVariant('ROAR-TS-NV', { suffix: '500G', weightGrams: 500, priceVnd: 69000, inventory: 0, status: 'pending_stock' }),
    ],
  },
  // 20
  {
    sortOrder: 20,
    sku: 'ROAR-GR-GN',
    slug: 'granola',
    groupKey: 'granola_banh_hat',
    subCategory: 'Granola & Bánh hạt',
    nameVi: 'Granola',
    nameEn: 'Granola',
    subtitleVi: 'Yến mạch & hạt nướng giòn ít ngọt · Bữa sáng Eat Clean 60 giây',
    subtitleEn: 'Oven-baked nut-rich granola · 60-second clean breakfast',
    descriptionVi:
      'Granola nướng chậm lò đối lưu giòn rụm giàu hạt điều, hạnh nhân, bí xanh và yến mạch nguyên cám — ít ngọt giàu chất xơ Beta-Glucan, tuyệt vời dùng cùng sữa chua & cà phê sáng.',
    descriptionEn:
      'Slow-baked golden clusters packed with rolled oats, cashews, almonds, and pumpkin seeds — lightly sweetened and fiber-rich for effortless morning bowls.',
    imageKey: 'roar_brand_granola_bites_box',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-GR-GN', { suffix: '250G', weightGrams: 250, priceVnd: 79000, inventory: 20, status: 'active' }),
      makeBagVariant('ROAR-GR-GN', { suffix: '500G', weightGrams: 500, priceVnd: 149000, inventory: 14, status: 'active' }),
    ],
  },
  // 21
  {
    sortOrder: 21,
    sku: 'ROAR-GR-BH',
    slug: 'banh-hat-dinh-duong',
    groupKey: 'granola_banh_hat',
    subCategory: 'Granola & Bánh hạt',
    nameVi: 'Bánh hạt dinh dưỡng',
    nameEn: 'Nut & Seed Snack Bites',
    subtitleVi: 'Phủ đầy hạt nướng giòn ít ngọt · Hộp 10 gói × 20 g & Túi 500 g',
    subtitleEn: 'Nut-packed crisp baked bites · Box 10 × 20 g & 500 g Bag',
    descriptionVi:
      'Bánh hạt dinh dưỡng nướng giòn phủ dày hạnh nhân, điều, bí xanh và mè rang (~105 kcal/gói 20 g) — chọn Hộp 10 gói × 20 g tiện mang đi làm hoặc Túi 500 g tiết kiệm.',
    descriptionEn:
      'Oven-baked crispy bites layered with almonds, cashews, pumpkin seeds, and sesame (~105 kcal per 20 g pack) in a Box of 10 × 20 g or 500 g Bag.',
    imageKey: 'roar_brand_granola_bites_box',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      {
        id: 'var-roar-gr-bh-10x20g',
        sku: 'ROAR-GR-BH-10X20G',
        label: 'Hộp 10 gói × 20 g',
        labelEn: 'Box of 10 × 20 g',
        weightGrams: 200,
        packCount: 10,
        unitWeightGrams: 20,
        packagingType: 'box_packs',
        packagingLabelVi: 'Hộp 10 gói × 20 g',
        packagingLabelEn: 'Box of 10 × 20 g',
        priceVnd: 79000,
        priceUsd: toUsd(79000),
        inventory: 26,
        status: 'active',
        imageKey: '',
      },
      makeBagVariant('ROAR-GR-BH', { suffix: '500G', weightGrams: 500, priceVnd: 169000, inventory: 16, status: 'active' }),
    ],
  },
  // 22
  {
    sortOrder: 22,
    sku: 'ROAR-CA-BC',
    slug: 'bot-cacao',
    groupKey: 'cacao_pha_che',
    subCategory: 'Cacao pha chế',
    nameVi: 'Bột cacao',
    nameEn: 'Cacao Powder',
    subtitleVi: '100% cacao nguyên chất không đường · Mịn mượt chuẩn pha Cacao & Mocha',
    subtitleEn: '100% pure unsweetened cacao · Velvety barista standard for Cacao & Mocha',
    descriptionVi:
      'Bột cacao nguyên chất 100% nghiền siêu mịn không pha đường hay bột trộn, giàu Flavanol & hương sô-cô-la rang trầm ấm — lý tưởng pha Cacao nóng/đá, ROAR Dirty Mocha và làm bánh.',
    descriptionEn:
      '100% pure unsweetened ultra-fine cacao powder with zero sugar or fillers — deep dark-chocolate aroma crafted for Hot Cacao, Iced Lattes, ROAR Mocha, and baking.',
    imageKey: 'roar_brand_cacao_pouch',
    hasRealProductPhoto: true,
    featured: 0,
    variants: [
      makeBagVariant('ROAR-CA-BC', { suffix: '200G', weightGrams: 200, priceVnd: 119000, inventory: 22, status: 'active' }),
      makeBagVariant('ROAR-CA-BC', { suffix: '500G', weightGrams: 500, priceVnd: 269000, inventory: 14, status: 'active' }),
    ],
  },
];

export const NUTS_SNACKS_ORDER_MAP: Record<string, number> = Object.fromEntries(
  NUTS_SNACKS_CATALOG.map((item) => [item.sku, item.sortOrder])
);

export function normalizeCategoryParam(raw?: string | null): string {
  const val = String(raw || '').trim().toLowerCase();
  if (!val) return '';
  if (val === 'ca-phe-phin-giay' || val === 'drip-bag') return 'drip_bag';
  if (
    val === NUTS_SNACKS_CATEGORY_SLUG ||
    val === 'nuts-snacks-cacao' ||
    val === 'nuts_snacks_cacao' ||
    val === 'hat-cacao'
  ) {
    return NUTS_SNACKS_CATEGORY_KEY;
  }
  return val;
}

export function isVariantBuyable(variant: {
  status?: string;
  inventory?: number;
} | null | undefined, productStatus?: string): boolean {
  if (!variant) return false;
  if (productStatus === 'out_of_stock' || productStatus === 'draft') return false;
  const st = String(variant.status || 'active').toLowerCase();
  if (st === 'out_of_stock' || st === 'pending_stock' || st === 'draft' || st === 'inactive') {
    return false;
  }
  if (typeof variant.inventory === 'number' && variant.inventory <= 0) {
    return false;
  }
  return true;
}

export function getVariantAvailabilityMeta(
  variant: { status?: string; inventory?: number } | null | undefined,
  productStatus?: string
): {
  buyable: boolean;
  code: 'in_stock' | 'out_of_stock' | 'pending_stock' | 'draft';
  labelVi: string;
  labelEn: string;
} {
  if (!variant || productStatus === 'draft' || variant.status === 'draft') {
    return { buyable: false, code: 'draft', labelVi: 'Tạm ẩn', labelEn: 'Unavailable' };
  }
  if (variant.status === 'pending_stock') {
    return {
      buyable: false,
      code: 'pending_stock',
      labelVi: 'Chờ nhập hàng',
      labelEn: 'Pending Stock',
    };
  }
  if (productStatus === 'out_of_stock' || variant.status === 'out_of_stock' || (typeof variant.inventory === 'number' && variant.inventory <= 0)) {
    return {
      buyable: false,
      code: 'out_of_stock',
      labelVi: 'Tạm hết hàng',
      labelEn: 'Out of Stock',
    };
  }
  return {
    buyable: true,
    code: 'in_stock',
    labelVi: typeof variant.inventory === 'number' ? `Còn ${variant.inventory} SP` : 'Sẵn hàng',
    labelEn: typeof variant.inventory === 'number' ? `${variant.inventory} in stock` : 'In Stock',
  };
}

export function getDefaultVariantIndex(
  variants: Array<{ status?: string; inventory?: number }> | undefined,
  productStatus?: string
): number {
  if (!Array.isArray(variants) || variants.length === 0) return 0;
  const firstBuyable = variants.findIndex((v) => isVariantBuyable(v, productStatus));
  return firstBuyable >= 0 ? firstBuyable : 0;
}

export function getProductSellablePriceSummary(product: {
  price_vnd: number;
  price_usd: number;
  status?: string;
  variants?: Array<{
    priceVnd: number;
    priceUsd: number;
    status?: string;
    inventory?: number;
  }>;
}): {
  minVnd: number;
  maxVnd: number;
  minUsd: number;
  hasDifferentPrices: boolean;
  sellableCount: number;
  allPendingStock: boolean;
  hasAnyBuyable: boolean;
} {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  if (variants.length === 0) {
    const buyable = product.status !== 'out_of_stock' && product.status !== 'draft';
    return {
      minVnd: product.price_vnd,
      maxVnd: product.price_vnd,
      minUsd: product.price_usd,
      hasDifferentPrices: false,
      sellableCount: buyable ? 1 : 0,
      allPendingStock: false,
      hasAnyBuyable: buyable,
    };
  }

  const buyableVariants = variants.filter((v) => isVariantBuyable(v, product.status));
  const pool = buyableVariants.length > 0 ? buyableVariants : variants;
  const sorted = [...pool].sort((a, b) => Number(a.priceVnd || 0) - Number(b.priceVnd || 0));
  const minItem = sorted[0];
  const maxItem = sorted[sorted.length - 1];
  const allPendingStock =
    buyableVariants.length === 0 && variants.every((v) => v.status === 'pending_stock');

  return {
    minVnd: Number(minItem?.priceVnd ?? product.price_vnd),
    maxVnd: Number(maxItem?.priceVnd ?? product.price_vnd),
    minUsd: Number(minItem?.priceUsd ?? product.price_usd),
    hasDifferentPrices: Number(minItem?.priceVnd ?? 0) !== Number(maxItem?.priceVnd ?? 0),
    sellableCount: buyableVariants.length,
    allPendingStock,
    hasAnyBuyable: buyableVariants.length > 0,
  };
}

export function stripInternalVariantFields<T extends Record<string, any>>(variants: T[]): T[] {
  if (!Array.isArray(variants)) return [];
  return variants.map((v) => {
    if (!v || typeof v !== 'object') return v;
    const { costVnd: _omitCost, internalNote: _omitNote, ...publicFields } = v as any;
    return publicFields as T;
  });
}

export function sortNutsSnacksProducts<T extends { sku?: string; id?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const orderA = NUTS_SNACKS_ORDER_MAP[String(a.sku || '')] ?? 999;
    const orderB = NUTS_SNACKS_ORDER_MAP[String(b.sku || '')] ?? 999;
    if (orderA !== orderB) return orderA - orderB;
    return Number(a.id || 0) - Number(b.id || 0);
  });
}
