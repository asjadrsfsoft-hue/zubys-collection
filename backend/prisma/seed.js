require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { prisma } = require('../src/config/db');
const { computeDiscountPercent } = require('../src/utils/slug');

async function seed() {
  console.log("Seeding Zuby's Collection SQLite database...");

  // 1. Roles
  const roles = [
    { name: 'CUSTOMER', description: 'Standard storefront customer' },
    { name: 'STAFF', description: 'Store operations staff' },
    { name: 'ADMIN', description: 'Store administrator' },
    { name: 'SUPER_ADMIN', description: 'Full platform administrator' },
  ];
  for (const r of roles) {
    await prisma.role.upsert({ where: { name: r.name }, update: {}, create: r });
  }

  // 2. Categories
  const ladies = await prisma.category.upsert({
    where: { slug: 'ladies' },
    update: {},
    create: {
      name: 'Ladies Collection',
      slug: 'ladies',
      description: 'Curated Pakistani designer pret, embroidered lawn, festive formals, and unstitched fabrics.',
      imageUrl: '/images/campaigns/cat-ladies.webp',
      displayOrder: 1,
      isActive: true,
    },
  });

  const ladiesPret = await prisma.category.upsert({
    where: { slug: 'ladies-pret' },
    update: {},
    create: {
      name: 'Ladies Pret',
      slug: 'ladies-pret',
      description: 'Ready-to-wear embroidered kurtas, luxury silk formals, and contemporary eastern ensembles.',
      imageUrl: '/images/products/ladies-ivory-pret.webp',
      parentId: ladies.id,
      displayOrder: 1,
      isActive: true,
    },
  });

  const ladiesUnstitched = await prisma.category.upsert({
    where: { slug: 'ladies-unstitched' },
    update: {},
    create: {
      name: 'Ladies Unstitched',
      slug: 'ladies-unstitched',
      description: 'Three-piece unstitched lawn, chikankari, and festive chiffon suites crafted for bespoke tailoring.',
      imageUrl: '/images/products/ladies-sage-unstitched.webp',
      parentId: ladies.id,
      displayOrder: 2,
      isActive: true,
    },
  });

  const gents = await prisma.category.upsert({
    where: { slug: 'gents' },
    update: {},
    create: {
      name: 'Gents Collection',
      slug: 'gents',
      description: 'Refined Pakistani menswear featuring tailored wash-and-wear kurtas, waistcoats, and fine wool suiting.',
      imageUrl: '/images/campaigns/cat-gents.webp',
      displayOrder: 2,
      isActive: true,
    },
  });

  const gentsSuits = await prisma.category.upsert({
    where: { slug: 'gents-suits' },
    update: {},
    create: {
      name: 'Gents Suits',
      slug: 'gents-suits',
      description: 'Tropical wool suiting, structured blazers, and ceremonial waistcoats tailored for distinction.',
      imageUrl: '/images/products/gents-charcoal-suit.webp',
      parentId: gents.id,
      displayOrder: 1,
      isActive: true,
    },
  });

  const gentsKurtas = await prisma.category.upsert({
    where: { slug: 'gents-kurtas' },
    update: {},
    create: {
      name: 'Gents Kurtas',
      slug: 'gents-kurtas',
      description: 'Egyptian cotton, embroidered festive kurtas, and crisp everyday shalwar kameez sets.',
      imageUrl: '/images/products/gents-navy-kurta.webp',
      parentId: gents.id,
      displayOrder: 2,
      isActive: true,
    },
  });

  const western = await prisma.category.upsert({
    where: { slug: 'western' },
    update: {},
    create: {
      name: 'Western Collection',
      slug: 'western',
      description: 'Effortless contemporary layering, co-ord sets, structured overshirts, and smart-casual tailoring.',
      imageUrl: '/images/campaigns/cat-western.webp',
      displayOrder: 3,
      isActive: true,
    },
  });

  // 3. Brands (House lines + 10 Pakistani Designer Brand directory entries)
  const brandRecords = [
    { name: "Zuby's Atelier", slug: 'zubys-atelier', description: "Zuby's Collection signature women's studio edit crafted in fine embroidered lawn, jacquard, and festive chiffon.", isFeatured: false, isHouseBrand: true, displayOrder: 100 },
    { name: "Zuby's Heritage", slug: 'zubys-heritage', description: "Zuby's Collection refined menswear house line specializing in Egyptian cotton kurtas, waistcoats, and tropical wool suiting.", isFeatured: false, isHouseBrand: true, displayOrder: 101 },
    { name: "Zuby's Urban", slug: 'zubys-urban', description: "Zuby's Collection contemporary western & smart-casual wardrobe essentials designed for modern everyday wear.", isFeatured: false, isHouseBrand: true, displayOrder: 102 },
    { name: 'Khaadi', slug: 'khaadi', description: 'Celebrated Pakistani textile house known for vibrant prints, craft-inspired weaves, and contemporary pret.', isFeatured: true, isHouseBrand: false, displayOrder: 1 },
    { name: 'Sana Safinaz', slug: 'sana-safinaz', description: 'Iconic Pakistani fashion label recognized for luxury lawn, haute pret, and statement festive wear.', isFeatured: true, isHouseBrand: false, displayOrder: 2 },
    { name: 'Gul Ahmed', slug: 'gul-ahmed', description: 'Heritage textile powerhouse offering premium unstitched summer lawn, menswear fabrics, and seasonal edits.', isFeatured: true, isHouseBrand: false, displayOrder: 3 },
    { name: 'Limelight', slug: 'limelight', description: 'Contemporary eastern & western fashion favorite known for everyday pret, co-ords, and seasonal silhouettes.', isFeatured: true, isHouseBrand: false, displayOrder: 4 },
    { name: 'Nishat', slug: 'nishat', description: 'Renowned Pakistani linen and lawn collections blending timeless motifs with modern color palettes.', isFeatured: true, isHouseBrand: false, displayOrder: 5 },
    { name: 'Outfitters', slug: 'outfitters', description: 'Leading Pakistani urban western-wear label offering denim, outerwear, and street-smart casuals.', isFeatured: true, isHouseBrand: false, displayOrder: 6 },
    { name: 'J.', slug: 'j-dot', description: 'Distinguished traditional fashion house renowned for eastern kurtas, festive shalwar kameez, and fragrances.', isFeatured: true, isHouseBrand: false, displayOrder: 7 },
    { name: 'Bonanza Satrangi', slug: 'bonanza-satrangi', description: 'Vibrant multi-category fashion house known for accessible designer lawn, winter knits, and eastern pret.', isFeatured: true, isHouseBrand: false, displayOrder: 8 },
    { name: 'Lawrencepur', slug: 'lawrencepur', description: 'Pakistan’s flagship heritage suiting & wool-craft label synonymous with bespoke menswear tailoring.', isFeatured: true, isHouseBrand: false, displayOrder: 9 },
    { name: 'Sapphire', slug: 'sapphire', description: 'Modern Pakistani luxury retail brand admired for elevated basics, botanical lawn, and refined pret.', isFeatured: true, isHouseBrand: false, displayOrder: 10 },
  ];

  const brandMap = {};
  for (const b of brandRecords) {
    const rec = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { displayOrder: b.displayOrder, isFeatured: b.isFeatured, isHouseBrand: b.isHouseBrand },
      create: b,
    });
    brandMap[b.slug] = rec;
  }

  // 4. Products (12 original Zuby's Collection studio catalog items with unique bespoke fashion photography)
  const productsData = [
    {
      name: 'Embroidered Lawn 3-Piece Suit',
      slug: 'embroidered-lawn-3-piece-suit',
      sku: 'ZC-LP-1001',
      brandId: brandMap['zubys-atelier'].id,
      categoryId: ladies.id,
      subcategoryId: ladiesPret.id,
      shortDescription: 'Cream and burgundy floral embroidered 3-piece summer lawn ensemble with printed-border dupatta.',
      description: 'Tailored from breathable combed Pakistani cotton lawn, this three-piece signature pret ensemble showcases delicate burgundy and rose resham floral embroidery across the front panel and cuffs. Paired with straight cotton trousers and a light chiffon-voile dupatta framed by artisanal borders for effortless daytime elegance.',
      specifications: {
        Fabric: '100% Combed Swiss Lawn',
        Pieces: '3-Piece (Shirt, Straight Trouser, Dupatta)',
        Embroidery: 'Multi-head Resham Floral Threadwork',
        Season: 'Spring / Summer',
        Care: 'Gentle Hand Wash or Dry Clean',
      },
      price: 10980,
      salePrice: 5490,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/ladies-embroidered-lawn.webp', altText: 'Embroidered Lawn 3-Piece Suit in Cream and Burgundy', isFeatured: true },
        { url: '/images/campaigns/promo-lawn.webp', altText: 'Embroidered Lawn fabric close-up detail', isFeatured: false },
      ],
      variants: [
        { size: 'XS', color: 'Cream & Burgundy', colorHex: '#981B32', sku: 'ZC-LP-1001-XS', stockQuantity: 8 },
        { size: 'S', color: 'Cream & Burgundy', colorHex: '#981B32', sku: 'ZC-LP-1001-S', stockQuantity: 14 },
        { size: 'M', color: 'Cream & Burgundy', colorHex: '#981B32', sku: 'ZC-LP-1001-M', stockQuantity: 18 },
        { size: 'L', color: 'Cream & Burgundy', colorHex: '#981B32', sku: 'ZC-LP-1001-L', stockQuantity: 12 },
        { size: 'XL', color: 'Cream & Burgundy', colorHex: '#981B32', sku: 'ZC-LP-1001-XL', stockQuantity: 6 },
      ],
    },
    {
      name: 'Luxury Embroidered Navy Kurta',
      slug: 'luxury-embroidered-navy-kurta',
      sku: 'ZC-GK-2001',
      brandId: brandMap['zubys-heritage'].id,
      categoryId: gents.id,
      subcategoryId: gentsKurtas.id,
      shortDescription: 'Deep midnight navy cotton kurta detailed with geometric bronze neckline embroidery.',
      description: 'Crafted from fine mercerized cotton with a crisp structured drape, our Luxury Embroidered Navy Kurta features heritage geometric bronze-beige threadwork along the placket and band collar. Designed for festive gatherings, Eid dinners, and refined evening wear.',
      specifications: {
        Fabric: 'Mercerized Egyptian Cotton',
        Pieces: '2-Piece (Embroidered Kurta & White Shalwar)',
        Collar: 'Structured Mandarin Band Collar',
        Fit: 'Tailored Regular Fit',
        Care: 'Dry Clean Recommended',
      },
      price: 6800,
      salePrice: 4250,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/gents-navy-kurta.webp', altText: 'Luxury Embroidered Navy Kurta with White Shalwar', isFeatured: true },
      ],
      variants: [
        { size: 'S', color: 'Midnight Navy', colorHex: '#1D2940', sku: 'ZC-GK-2001-S', stockQuantity: 10 },
        { size: 'M', color: 'Midnight Navy', colorHex: '#1D2940', sku: 'ZC-GK-2001-M', stockQuantity: 16 },
        { size: 'L', color: 'Midnight Navy', colorHex: '#1D2940', sku: 'ZC-GK-2001-L', stockQuantity: 15 },
        { size: 'XL', color: 'Midnight Navy', colorHex: '#1D2940', sku: 'ZC-GK-2001-XL', stockQuantity: 9 },
        { size: 'XXL', color: 'Midnight Navy', colorHex: '#1D2940', sku: 'ZC-GK-2001-XXL', stockQuantity: 5 },
      ],
    },
    {
      name: 'Tailored Sand Cotton Kurta',
      slug: 'tailored-sand-cotton-kurta',
      sku: 'ZC-GK-2002',
      brandId: brandMap['zubys-heritage'].id,
      categoryId: gents.id,
      subcategoryId: gentsKurtas.id,
      shortDescription: 'Minimalist warm sand-beige Egyptian cotton kurta with clean concealed placket.',
      description: 'An understated menswear staple woven from long-staple Egyptian cotton in warm desert sand. Finished with a clean concealed button placket, crisp cuffs, and breathable side-seam pockets for all-day comfort through Pakistan’s warm seasons.',
      specifications: {
        Fabric: 'Long-Staple Egyptian Cotton',
        Pieces: '2-Piece (Kurta & Matching Pajama)',
        Collar: 'Minimalist Band Collar',
        Fit: 'Tailored Modern Fit',
        Care: 'Machine Wash Cold / Steam Iron',
      },
      price: 8500,
      salePrice: 6800,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: false,
      images: [
        { url: '/images/products/gents-ivory-kurta.webp', altText: 'Tailored Sand Cotton Kurta', isFeatured: true },
      ],
      variants: [
        { size: 'S', color: 'Warm Sand', colorHex: '#D7CBB8', sku: 'ZC-GK-2002-S', stockQuantity: 7 },
        { size: 'M', color: 'Warm Sand', colorHex: '#D7CBB8', sku: 'ZC-GK-2002-M', stockQuantity: 14 },
        { size: 'L', color: 'Warm Sand', colorHex: '#D7CBB8', sku: 'ZC-GK-2002-L', stockQuantity: 12 },
        { size: 'XL', color: 'Warm Sand', colorHex: '#D7CBB8', sku: 'ZC-GK-2002-XL', stockQuantity: 8 },
      ],
    },
    {
      name: 'Botanical Printed Casual Co-Ord',
      slug: 'botanical-printed-casual-co-ord',
      sku: 'ZC-WC-3001',
      brandId: brandMap['zubys-urban'].id,
      categoryId: western.id,
      subcategoryId: null,
      shortDescription: 'Relaxed two-piece botanical-print cotton tunic and matching wide-leg trousers.',
      description: 'Effortless resort-meets-city styling in a soft sage and warm sand botanical print. This coordinated button-down tunic and relaxed straight-leg trouser set moves seamlessly from daytime errands to weekend brunches.',
      specifications: {
        Fabric: 'Breathable Cotton Cambric',
        Pieces: '2-Piece Co-Ord (Shirt & Trouser)',
        Silhouette: 'Relaxed Straight Fit',
        Season: 'All-Season',
        Care: 'Cold Gentle Wash',
      },
      price: 5490,
      salePrice: 3990,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/ladies-printed-coord.webp', altText: 'Botanical Printed Casual Co-Ord Set', isFeatured: true },
      ],
      variants: [
        { size: 'XS', color: 'Sage Botanical', colorHex: '#9BA892', sku: 'ZC-WC-3001-XS', stockQuantity: 9 },
        { size: 'S', color: 'Sage Botanical', colorHex: '#9BA892', sku: 'ZC-WC-3001-S', stockQuantity: 15 },
        { size: 'M', color: 'Sage Botanical', colorHex: '#9BA892', sku: 'ZC-WC-3001-M', stockQuantity: 18 },
        { size: 'L', color: 'Sage Botanical', colorHex: '#9BA892', sku: 'ZC-WC-3001-L', stockQuantity: 11 },
      ],
    },
    {
      name: 'Maroon Zari Festive Chiffon Suit',
      slug: 'maroon-zari-festive-chiffon-suit',
      sku: 'ZC-LP-1002',
      brandId: brandMap['zubys-atelier'].id,
      categoryId: ladies.id,
      subcategoryId: ladiesPret.id,
      shortDescription: 'Regal deep burgundy chiffon formal 3-piece detailed with antique gold zari & sequin embroidery.',
      description: 'Designed for wedding festivities and formal evening soirées, this deep maroon crinkle chiffon ensemble features hand-finished antique gold zari, tilla, and fine micro-sequin work across the neckline, hemline, and scalloped dupatta.',
      specifications: {
        Fabric: 'Pure Crinkle Chiffon with Raw Silk Lining',
        Pieces: '3-Piece (Shirt, Raw Silk Trouser, Embroidered Dupatta)',
        Work: 'Zari, Tilla & Fine Sequin Embroidery',
        Occasion: 'Festive / Wedding Formal',
        Care: 'Dry Clean Only',
      },
      price: 22500,
      salePrice: 15750,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/ladies-maroon-festive.webp', altText: 'Maroon Zari Festive Chiffon Suit', isFeatured: true },
        { url: '/images/campaigns/hero-desktop.webp', altText: 'Festive campaign editorial view', isFeatured: false },
      ],
      variants: [
        { size: 'XS', color: 'Deep Maroon', colorHex: '#720F24', sku: 'ZC-LP-1002-XS', stockQuantity: 4 },
        { size: 'S', color: 'Deep Maroon', colorHex: '#720F24', sku: 'ZC-LP-1002-S', stockQuantity: 7 },
        { size: 'M', color: 'Deep Maroon', colorHex: '#720F24', sku: 'ZC-LP-1002-M', stockQuantity: 9 },
        { size: 'L', color: 'Deep Maroon', colorHex: '#720F24', sku: 'ZC-LP-1002-L', stockQuantity: 6 },
        { size: 'XL', color: 'Deep Maroon', colorHex: '#720F24', sku: 'ZC-LP-1002-XL', stockQuantity: 4 },
      ],
    },
    {
      name: 'Sage Chikankari Unstitched Lawn',
      slug: 'sage-chikankari-unstitched-lawn',
      sku: 'ZC-LU-1003',
      brandId: brandMap['zubys-atelier'].id,
      categoryId: ladies.id,
      subcategoryId: ladiesUnstitched.id,
      shortDescription: 'Unstitched 3-piece sage green schiffli chikankari lawn with embroidered organza dupatta.',
      description: 'Tailor to your exact silhouette with our serene sage green unstitched summer lawn suite. Includes 3 meters of all-over schiffli chikankari embroidered shirt fabric, 2.5 meters of dyed cotton cambric trouser fabric, embroidered organza finishing borders, and a whisper-light embroidered dupatta.',
      specifications: {
        Fabric: 'Schiffli Chikankari Lawn & Organza Dupatta',
        Pieces: '3-Piece Unstitched Fabric Set',
        ShirtLength: '3.0 Meters',
        TrouserLength: '2.5 Meters',
        DupattaLength: '2.5 Meters',
      },
      price: 9200,
      salePrice: 6440,
      isBestseller: false,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/ladies-sage-unstitched.webp', altText: 'Sage Chikankari Unstitched Lawn Suit', isFeatured: true },
      ],
      variants: [
        { size: 'Unstitched', color: 'Sage Green', colorHex: '#8FA391', sku: 'ZC-LU-1003-UNST', stockQuantity: 25 },
      ],
    },
    {
      name: 'Ivory & Rose Embroidered Pret Suit',
      slug: 'ivory-jacquard-minimalist-pret',
      sku: 'ZC-LP-1004',
      brandId: brandMap['zubys-atelier'].id,
      categoryId: ladies.id,
      subcategoryId: ladiesPret.id,
      shortDescription: 'Warm ivory and dusty rose floral embroidered pret three-piece lawn ensemble with organza dupatta.',
      description: 'Refined daytime tailoring in warm ivory Swiss cotton lawn detailed with dusty rose floral resham embroidery and delicate lace finishing, paired with an embroidered sheer organza dupatta.',
      specifications: {
        Fabric: 'Swiss Cotton Lawn & Organza Dupatta',
        Pieces: '3-Piece Pret (Embroidered Shirt, Trouser, Dupatta)',
        ColorPalette: 'Warm Ivory & Dusty Rose',
        Season: 'Spring / Summer',
        Care: 'Gentle Hand Wash',
      },
      price: 8900,
      salePrice: 6230,
      isBestseller: false,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/ladies-ivory-pret.webp', altText: 'Ivory and Rose Embroidered Pret Suit', isFeatured: true },
      ],
      variants: [
        { size: 'S', color: 'Warm Ivory & Rose', colorHex: '#E8D5D0', sku: 'ZC-LP-1004-S', stockQuantity: 10 },
        { size: 'M', color: 'Warm Ivory & Rose', colorHex: '#E8D5D0', sku: 'ZC-LP-1004-M', stockQuantity: 12 },
        { size: 'L', color: 'Warm Ivory & Rose', colorHex: '#E8D5D0', sku: 'ZC-LP-1004-L', stockQuantity: 9 },
        { size: 'XL', color: 'Warm Ivory & Rose', colorHex: '#E8D5D0', sku: 'ZC-LP-1004-XL', stockQuantity: 5 },
      ],
    },
    {
      name: 'Charcoal Tropical Wool 2-Piece Suit',
      slug: 'charcoal-tropical-wool-2-piece-suit',
      sku: 'ZC-GS-2003',
      brandId: brandMap['zubys-heritage'].id,
      categoryId: gents.id,
      subcategoryId: gentsSuits.id,
      shortDescription: 'Sharp tailored charcoal grey tropical wool blazer and trouser suit with half-canvas construction.',
      description: 'Impeccably tailored from breathable tropical wool blend ideal for executive boardrooms and formal occasions across Pakistan. Features notch lapels, horn-style buttons, breathable Bemberg lining, and clean tapered trousers.',
      specifications: {
        Fabric: '70% Tropical Wool / 30% Fine Polyester Blend',
        Pieces: '2-Piece Suit (Single-Breasted Jacket & Trouser)',
        Construction: 'Structured Half-Canvas',
        Fit: 'Tailored Slim-Regular',
        Care: 'Dry Clean Only',
      },
      price: 34500,
      salePrice: 24150,
      isBestseller: true,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/gents-charcoal-suit.webp', altText: 'Charcoal Tropical Wool 2-Piece Suit', isFeatured: true },
        { url: '/images/campaigns/promo-suiting.webp', altText: 'Fine wool suiting fabric detail', isFeatured: false },
      ],
      variants: [
        { size: 'S', color: 'Charcoal Grey', colorHex: '#3B3D40', sku: 'ZC-GS-2003-S', stockQuantity: 5 },
        { size: 'M', color: 'Charcoal Grey', colorHex: '#3B3D40', sku: 'ZC-GS-2003-M', stockQuantity: 9 },
        { size: 'L', color: 'Charcoal Grey', colorHex: '#3B3D40', sku: 'ZC-GS-2003-L', stockQuantity: 8 },
        { size: 'XL', color: 'Charcoal Grey', colorHex: '#3B3D40', sku: 'ZC-GS-2003-XL', stockQuantity: 6 },
        { size: 'Custom', color: 'Charcoal Grey', colorHex: '#3B3D40', sku: 'ZC-GS-2003-CUST', stockQuantity: 10 },
      ],
    },
    {
      name: 'Espresso Jamawar Heritage Waistcoat Set',
      slug: 'espresso-jamawar-heritage-waistcoat-set',
      sku: 'ZC-GS-2004',
      brandId: brandMap['zubys-heritage'].id,
      categoryId: gents.id,
      subcategoryId: gentsSuits.id,
      shortDescription: 'Structured espresso brown self-textured waistcoat paired with an ivory wash-and-wear shalwar kameez.',
      description: 'Elevate festive and wedding attire with this tailored espresso brown waistcoat featuring tonal jamawar texture, welt chest pocket, and polished metal buttons, styled over a crisp off-white cotton-blend shalwar kameez.',
      specifications: {
        Fabric: 'Textured Jamawar Waistcoat & Cotton-Blend Suit',
        Pieces: '3-Piece (Waistcoat, Kameez & Shalwar)',
        Occasion: 'Festive / Nikah / Formal',
        Care: 'Dry Clean Only',
      },
      price: 16500,
      salePrice: 11900,
      isBestseller: false,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/gents-espresso-waistcoat.webp', altText: 'Espresso Jamawar Heritage Waistcoat Set', isFeatured: true },
      ],
      variants: [
        { size: 'S', color: 'Espresso Brown', colorHex: '#4A342B', sku: 'ZC-GS-2004-S', stockQuantity: 6 },
        { size: 'M', color: 'Espresso Brown', colorHex: '#4A342B', sku: 'ZC-GS-2004-M', stockQuantity: 11 },
        { size: 'L', color: 'Espresso Brown', colorHex: '#4A342B', sku: 'ZC-GS-2004-L', stockQuantity: 10 },
        { size: 'XL', color: 'Espresso Brown', colorHex: '#4A342B', sku: 'ZC-GS-2004-XL', stockQuantity: 5 },
      ],
    },
    {
      name: 'Camel Tailored Suede-Touch Overshirt',
      slug: 'camel-tailored-suede-touch-overshirt',
      sku: 'ZC-WC-3002',
      brandId: brandMap['zubys-urban'].id,
      categoryId: western.id,
      subcategoryId: null,
      shortDescription: 'Structured camel-tan cotton-suedette shacket with twin chest pockets and relaxed drape.',
      description: 'A versatile transitional layering piece crafted from brushed cotton-twill with a soft suede-like finish. Designed with dual flap chest pockets, tonal tortoiseshell buttons, and a relaxed silhouette that layers cleanly over tees and knits.',
      specifications: {
        Fabric: 'Brushed Cotton-Twill Suedette',
        Fit: 'Relaxed Layering Fit',
        Closure: 'Button Front with Cuffed Sleeves',
        Care: 'Machine Wash Cold',
      },
      price: 8900,
      salePrice: 6230,
      isBestseller: false,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/western-camel-overshirt.webp', altText: 'Camel Tailored Suede-Touch Overshirt', isFeatured: true },
      ],
      variants: [
        { size: 'XS', color: 'Warm Camel', colorHex: '#A67856', sku: 'ZC-WC-3002-XS', stockQuantity: 7 },
        { size: 'S', color: 'Warm Camel', colorHex: '#A67856', sku: 'ZC-WC-3002-S', stockQuantity: 12 },
        { size: 'M', color: 'Warm Camel', colorHex: '#A67856', sku: 'ZC-WC-3002-M', stockQuantity: 14 },
        { size: 'L', color: 'Warm Camel', colorHex: '#A67856', sku: 'ZC-WC-3002-L', stockQuantity: 8 },
      ],
    },
    {
      name: 'Cocoa Tailored Wash & Wear Kurta',
      slug: 'cocoa-tailored-wash-and-wear-kurta',
      sku: 'ZC-GK-2005',
      brandId: brandMap['zubys-heritage'].id,
      categoryId: gents.id,
      subcategoryId: gentsKurtas.id,
      shortDescription: 'Rich dark cocoa-brown wash-and-wear cotton kurta with tonal placket stitching and structured band collar.',
      description: 'Cut in a crisp tailored silhouette from crease-resistant Pakistani wash-and-wear cotton blend in deep cocoa brown. Detailed with tonal placket top-stitching and antique matte buttons for effortless year-round polish.',
      specifications: {
        Fabric: 'Premium Wash & Wear Cotton Blend',
        Pieces: '2-Piece (Kurta & Matching Shalwar)',
        Collar: 'Structured Mandarin Band Collar',
        Fit: 'Tailored Regular Fit',
        Care: 'Easy Machine Wash',
      },
      price: 7200,
      salePrice: 5400,
      isBestseller: false,
      isFeatured: true,
      isNewArrival: true,
      images: [
        { url: '/images/products/western-black-blazer.webp', altText: 'Cocoa Tailored Wash and Wear Kurta', isFeatured: true },
      ],
      variants: [
        { size: 'S', color: 'Dark Cocoa', colorHex: '#5A463C', sku: 'ZC-GK-2005-S', stockQuantity: 7 },
        { size: 'M', color: 'Dark Cocoa', colorHex: '#5A463C', sku: 'ZC-GK-2005-M', stockQuantity: 11 },
        { size: 'L', color: 'Dark Cocoa', colorHex: '#5A463C', sku: 'ZC-GK-2005-L', stockQuantity: 10 },
        { size: 'XL', color: 'Dark Cocoa', colorHex: '#5A463C', sku: 'ZC-GK-2005-XL', stockQuantity: 6 },
      ],
    },
  ];

  for (const p of productsData) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    const totalStock = p.variants.reduce((sum, v) => sum + v.stockQuantity, 0);
    await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        brandId: p.brandId,
        categoryId: p.categoryId,
        subcategoryId: p.subcategoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        specifications: JSON.stringify(p.specifications),
        price: p.price,
        salePrice: p.salePrice,
        discountPercent: computeDiscountPercent(p.price, p.salePrice),
        stockQuantity: totalStock,
        lowStockThreshold: 5,
        isBestseller: p.isBestseller,
        isFeatured: p.isFeatured,
        isNewArrival: p.isNewArrival,
        isPublished: true,
        seoTitle: `${p.name} | Zuby's Collection`,
        seoDescription: p.shortDescription,
        images: {
          create: p.images.map((img, i) => ({
            url: img.url,
            altText: img.altText,
            isFeatured: img.isFeatured,
            displayOrder: i,
          })),
        },
        variants: {
          create: p.variants.map((v) => ({
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            sku: v.sku,
            stockQuantity: v.stockQuantity,
          })),
        },
      },
    });
  }

  // 5. Banners (Hero + Dual Promo Banners matching design reference)
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: 'UP TO 70% OFF',
          subtitle: 'THE ALL-BRANDS EDIT',
          description: "UNMISSABLE DEALS ON PAKISTAN'S TOP DESIGNER BRANDS",
          ctaText: 'SHOP NOW',
          ctaUrl: '/sale',
          desktopImage: '/images/campaigns/hero-desktop.webp',
          mobileImage: '/images/campaigns/hero-desktop.webp',
          position: 'HERO',
          displayOrder: 1,
          isActive: true,
        },
        {
          title: 'DESIGNER LAWN EDIT',
          subtitle: 'SUMMER COLLECTION',
          description: 'Intricate schiffli, floral resham, and breathable unstitched fabrics.',
          ctaText: 'SHOP COLLECTION',
          ctaUrl: '/ladies/unstitched',
          desktopImage: '/images/campaigns/promo-lawn.webp',
          mobileImage: '/images/campaigns/promo-lawn.webp',
          position: 'PROMO_LEFT',
          displayOrder: 1,
          isActive: true,
        },
        {
          title: 'LAWRENCEPUR & GENTS SUITING',
          subtitle: 'BESPOKE MENSWEAR',
          description: 'Tropical wool suiting, structured waistcoats, and heritage kurtas.',
          ctaText: 'SHOP SUITING',
          ctaUrl: '/gents/suits',
          desktopImage: '/images/campaigns/promo-suiting.webp',
          mobileImage: '/images/campaigns/promo-suiting.webp',
          position: 'PROMO_RIGHT',
          displayOrder: 2,
          isActive: true,
        },
      ],
    });
  }

  // 6. Coupons
  const coupons = [
    {
      code: 'WELCOME10',
      description: '10% welcome savings on orders above PKR 3,000 (up to PKR 2,500 off)',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 3000,
      maxDiscount: 2500,
      isActive: true,
    },
    {
      code: 'ZUBYS500',
      description: 'Flat PKR 500 off on orders above PKR 4,000',
      discountType: 'FIXED',
      discountValue: 500,
      minOrderAmount: 4000,
      isActive: true,
    },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: {}, create: c });
  }

  // 7. Website Settings (editable via Admin Dashboard; no invented personal/store contact details)
  const defaultSettings = [
    { key: 'store_name', value: "ZUBY'S COLLECTION", group: 'STORE' },
    { key: 'store_tagline', value: 'LADIES & GENTS ALL BRANDS', group: 'STORE' },
    { key: 'store_description', value: "Pakistan's luxury fashion destination curating designer ladies pret, unstitched lawn, refined gents suiting, and contemporary western wear.", group: 'STORE' },
    { key: 'store_address', value: 'Store address configurable in Admin > Settings', group: 'STORE' },
    { key: 'store_phone', value: 'Configurable in Admin > Settings', group: 'STORE' },
    { key: 'store_whatsapp', value: 'Configurable in Admin > Settings', group: 'STORE' },
    { key: 'store_email', value: 'collectionzubys@gmail.com', group: 'STORE' },
    { key: 'business_hours', value: 'Mon – Sat: 11:00 AM – 9:00 PM PKT', group: 'STORE' },
    { key: 'currency', value: 'PKR', group: 'GENERAL' },
    { key: 'currency_symbol', value: 'PKR', group: 'GENERAL' },
    { key: 'shipping_charges', value: '250', group: 'SHIPPING' },
    { key: 'free_shipping_threshold', value: '5000', group: 'SHIPPING' },
    { key: 'announcement_enabled', value: 'true', group: 'ANNOUNCEMENT' },
    { key: 'announcement_text', value: 'UP TO 70% OFF ON ALL BRANDS | FREE NATIONWIDE DELIVERY | SHOP THE SALE', group: 'ANNOUNCEMENT' },
    { key: 'announcement_url', value: '/sale', group: 'ANNOUNCEMENT' },
    { key: 'bank_transfer_instructions', value: 'Bank account & IBAN details are configurable in Admin > Website Settings. Orders paid via Bank Transfer are verified by our team before dispatch.', group: 'PAYMENT' },
    { key: 'social_facebook', value: 'https://facebook.com', group: 'SOCIAL' },
    { key: 'social_instagram', value: 'https://instagram.com', group: 'SOCIAL' },
    { key: 'social_youtube', value: 'https://youtube.com', group: 'SOCIAL' },
    { key: 'seo_default_title', value: "Zuby's Collection | Premium Pakistani Fashion — Ladies, Gents & Western", group: 'SEO' },
    { key: 'seo_default_description', value: "Shop luxury Pakistani fashion at Zuby's Collection. Discover designer ladies pret, unstitched lawn, tailored gents kurtas & suiting, and modern western wear with nationwide delivery.", group: 'SEO' },
    { key: 'logo_url', value: '/images/logo.png', group: 'STORE' },
    { key: 'favicon_url', value: '/images/favicon.png', group: 'STORE' },
    { key: 'theme_primary_color', value: '#981B32', group: 'THEME' },
    { key: 'theme_primary_dark', value: '#720F24', group: 'THEME' },
    { key: 'theme_bg_ivory', value: '#F7F5F0', group: 'THEME' },
    { key: 'theme_charcoal', value: '#202020', group: 'THEME' },
    { key: 'newsletter_heading', value: 'STAY IN THE KNOW', group: 'FOOTER' },
    { key: 'newsletter_subtitle', value: 'Subscribe for exclusive brand offers, seasonal drops, and private sale access.', group: 'FOOTER' },
    { key: 'footer_copyright', value: "ZUBY'S COLLECTION. ALL RIGHTS RESERVED.", group: 'FOOTER' },
    {
      key: 'header_nav_links',
      value: JSON.stringify([
        { label: 'New In', to: '/new-in', highlight: false },
        { label: 'Ladies', to: '/ladies', mega: 'ladies', highlight: false },
        { label: 'Gents', to: '/gents', mega: 'gents', highlight: false },
        { label: 'Brands', to: '/brands', mega: 'brands', highlight: false },
        { label: 'Western', to: '/western', highlight: false },
        { label: 'Sale', to: '/sale', highlight: true },
      ]),
      group: 'NAVIGATION',
    },
  ];

  for (const s of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 8. Default Dynamic Homepage Sections (fully editable, reorderable & extensible in Admin > Page Builder)
  const existingSections = await prisma.pageSection.count({ where: { pageSlug: 'home' } });
  if (existingSections === 0) {
    await prisma.pageSection.createMany({
      data: [
        {
          pageSlug: 'home',
          sectionType: 'HERO',
          title: 'UP TO 70% OFF',
          subtitle: 'THE ALL-BRANDS EDIT',
          displayOrder: 1,
          isActive: true,
          content: JSON.stringify({
            description: "UNMISSABLE DEALS ON PAKISTAN'S TOP DESIGNER BRANDS",
            ctaText: 'SHOP NOW',
            ctaUrl: '/sale',
            desktopImage: '/images/campaigns/hero-desktop.webp',
            mobileImage: '/images/campaigns/hero-desktop.webp',
            align: 'left',
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'CATEGORY_GRID',
          title: 'SHOP BY CATEGORY',
          subtitle: '',
          displayOrder: 2,
          isActive: true,
          content: JSON.stringify({
            bgTone: 'ivory',
            cards: [
              {
                title: 'LADIES PRET & UNSTITCHED',
                ctaText: 'EXPLORE',
                to: '/ladies',
                image: '/images/campaigns/cat-ladies.webp',
              },
              {
                title: 'GENTS SUITING & KURTAS',
                ctaText: 'EXPLORE',
                to: '/gents',
                image: '/images/campaigns/cat-gents.webp',
              },
              {
                title: 'WESTERN & CASUALS',
                ctaText: 'EXPLORE',
                to: '/western',
                image: '/images/campaigns/cat-western.webp',
              },
            ],
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'FEATURED_PRODUCTS',
          title: 'TRENDING NOW',
          subtitle: 'BESTSELLERS AT UP TO 70% OFF',
          displayOrder: 3,
          isActive: true,
          content: JSON.stringify({
            bgTone: 'ivory',
            source: 'bestseller', // bestseller | newArrival | onSale | featured | all | category
            categorySlug: '',
            limit: 4,
            ctaText: 'View All Collection',
            ctaUrl: '/shop',
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'FEATURED_PRODUCTS',
          title: "WOMEN'S COLLECTION",
          subtitle: 'DESIGNER LADIES PRET, FESTIVE & UNSTITCHED LAWN',
          displayOrder: 4,
          isActive: true,
          content: JSON.stringify({
            bgTone: 'white',
            source: 'category',
            categorySlug: 'ladies',
            limit: 4,
            ctaText: 'Shop All Ladies',
            ctaUrl: '/ladies',
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'FEATURED_PRODUCTS',
          title: "MEN'S COLLECTION",
          subtitle: 'TAILORED GENTS KURTAS, WAISTCOATS & WOOL SUITING',
          displayOrder: 5,
          isActive: true,
          content: JSON.stringify({
            bgTone: 'ivory',
            source: 'category',
            categorySlug: 'gents',
            limit: 4,
            ctaText: 'Shop All Gents',
            ctaUrl: '/gents',
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'PROMO_SPLIT',
          title: 'Seasonal Campaign Banners',
          subtitle: '',
          displayOrder: 6,
          isActive: true,
          content: JSON.stringify({
            left: {
              title: 'DESIGNER LAWN EDIT',
              ctaText: 'SHOP COLLECTION',
              ctaUrl: '/ladies/unstitched',
              image: '/images/campaigns/promo-lawn.webp',
            },
            right: {
              title: 'LAWRENCEPUR & GENTS SUITING',
              ctaText: 'SHOP SUITING',
              ctaUrl: '/gents/suits',
              image: '/images/campaigns/promo-suiting.webp',
            },
          }),
        },
        {
          pageSlug: 'home',
          sectionType: 'BRANDS_STRIP',
          title: 'OUR BRANDS',
          subtitle: "Discover Pakistan's celebrated fashion houses curated in our independent multi-brand directory.",
          displayOrder: 7,
          isActive: true,
          content: JSON.stringify({
            bgTone: 'ivory',
            disclaimer:
              "Zuby's Collection operates as an independent multi-brand fashion retailer; brand names are listed for catalog organization and do not imply official brand affiliation unless explicitly stated.",
          }),
        },
      ],
    });
  }

  // 9. Editable System CMS Pages (editable in Admin > Website Pages; plus Admin can create new custom pages)
  const systemPages = [
    {
      slug: 'about',
      title: "Curating Pakistan's Finest Fashion Under One Roof",
      subtitle: 'Our Heritage & Vision',
      heroImage: '/images/campaigns/hero-desktop.webp',
      body: "Zuby's Collection was established with a singular purpose: to make timeless Pakistani craftsmanship, contemporary prêt-à-porter, tailored menswear, and versatile western styling effortlessly accessible to discerning shoppers across Pakistan.\n\nFrom intricately embroidered Swiss lawn and festive crinkle chiffon for women, to long-staple Egyptian cotton kurtas and structured tropical wool suiting for men, every piece in our catalog is selected for fabric authenticity, silhouette precision, and enduring seasonal value.",
      seoTitle: "About Us | Zuby's Collection",
      seoDescription: "Learn about Zuby's Collection — Pakistan's luxury fashion destination for ladies pret, unstitched lawn, gents suiting, and contemporary western wear.",
      isSystemPage: true,
      isPublished: true,
    },
    {
      slug: 'faqs',
      title: 'Frequently Asked Questions',
      subtitle: "Answers to common questions about ordering, sizing, shipping, and exchanges at Zuby's Collection.",
      body: JSON.stringify([
        {
          q: 'How long does delivery take across Pakistan?',
          a: 'Orders to major cities (Islamabad, Rawalpindi, Lahore, Karachi, Faisalabad, Multan, Peshawar) typically arrive within 2–4 working days after confirmation. Remote locations take 4–6 working days.',
        },
        {
          q: 'What payment methods are accepted?',
          a: 'We currently support Cash on Delivery (COD) nationwide as well as verified Bank Transfer. Orders placed via Bank Transfer are dispatched once payment receipt is verified by our accounts team.',
        },
        {
          q: 'How do I choose the right size for Pakistani pret or gents kurtas?',
          a: 'Each product detail page lists available sizes (XS through XXL, Unstitched, or Custom where offered) along with fabric details. If you are between sizes, we recommend selecting the larger size.',
        },
        {
          q: 'Can I exchange an item if the size does not fit?',
          a: 'Yes. Unworn, unwashed garments with original tags and packaging intact can be exchanged within 7 days of delivery. Unstitched suits must be returned uncut in original condition.',
        },
        {
          q: 'How can I track my parcel after ordering?',
          a: 'Immediately after placing an order you receive a unique order number (e.g. ZC-261222-XXXXXX). Visit our Track Your Order page anytime for live status and courier tracking updates.',
        },
      ]),
      isSystemPage: true,
      isPublished: true,
    },
    {
      slug: 'shipping',
      title: 'Shipping & Delivery',
      subtitle: 'Nationwide courier delivery rates, dispatch schedules, and order verification details across Pakistan.',
      body: "All Cash on Delivery orders are verified via phone or WhatsApp before dispatch. Orders placed before 2:00 PM PKT (Monday–Saturday) are processed the same business day.\n\nStandard transit time is 2–4 working days for major cities and 4–6 working days for out-of-city destinations across Pakistan. Once handed over to our courier partner, your tracking number is added to your order profile.",
      isSystemPage: true,
      isPublished: true,
    },
    {
      slug: 'returns',
      title: 'Return & Exchange Policy',
      subtitle: 'Clear, fair exchange and return guidelines to ensure you shop with confidence.',
      body: "At Zuby's Collection, we inspect every garment prior to dispatch. If you receive a defective, damaged, or incorrect article — or wish to exchange a size — please contact our client care team within 7 days of delivery with your order number.\n\n• Items must be unused, unwashed, unaltered, and free of perfume or stains.\n• Original brand tags, price labels, and inner packaging must remain intact.\n• Unstitched three-piece suits must be returned uncut with all accompanying borders and dupattas.\n• Clearance or final-sale items discounted above 50% are eligible for exchange only in case of manufacturing defect or wrong item dispatched.",
      isSystemPage: true,
      isPublished: true,
    },
    {
      slug: 'privacy-policy',
      title: 'Privacy Policy',
      subtitle: "How Zuby's Collection collects, protects, and uses your personal information.",
      body: "Zuby's Collection respects your privacy and safeguards every detail you share while browsing or placing an order on our storefront.\n\nWhen you register an account or complete checkout, we collect your name, email address, phone/WhatsApp number, and shipping address strictly to fulfill deliveries, confirm COD parcels, and provide order tracking updates. Passwords are stored exclusively as salted cryptographic hashes.\n\nWe never sell or rent customer lists. Necessary shipping details are shared solely with licensed courier partners to deliver your parcel.",
      isSystemPage: true,
      isPublished: true,
    },
    {
      slug: 'terms',
      title: 'Terms & Conditions',
      subtitle: "Terms governing purchases, pricing, product representation, and use of Zuby's Collection.",
      body: "All prices are listed in Pakistani Rupees (PKR) and validated server-side at checkout. Zuby's Collection reserves the right to correct typographical errors or adjust promotional pricing prior to order confirmation.\n\nWe photograph our garments under neutral studio lighting to reflect true fabric tones; slight variations may occur depending on screen calibration. All orders are subject to live stock confirmation.\n\nWhere third-party Pakistani designer brands are referenced in our catalog directory, Zuby's Collection operates as an independent multi-brand retailer and does not claim official brand ownership or authorization unless explicitly stated.",
      isSystemPage: true,
      isPublished: true,
    },
  ];

  for (const pg of systemPages) {
    await prisma.cmsPage.upsert({
      where: { slug: pg.slug },
      update: {},
      create: pg,
    });
  }

  console.log("Seed completed successfully! (Note: Run `npm run create-admin` or visit /admin/login to securely initialize the administrator account.)");
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
