/* =========================================================================
   VELOUR GHOST — CATALOG
   Source of truth: Master Brand Bible, December 2026.
   Each object maps 1:1 to a Shopify product (metafields for code, edition,
   inks, signatures). Copy stays plain and modern: the lore lives in the
   garments, not on the site. Neck prints and hidden clues are found after
   purchase, so they are deliberately not listed here.

   Undecided in the bible (update when decided):
   - price: null shows "Price announced before launch".
     Hero hoodie is either under $80 or about $115–135.
   - edition: suggested sizes (20 hoodies, 25 tees, 25 long sleeves).
   - sold: number of pieces sold; null hides the edition counter.
   - Masquerade front: embroidered Eye (used here) or a small chest wordmark.

   Images: leave `images` null to show the vector mockups, or add real
   photography (black backdrop, one hard light, back art shot straight on):
     images: { back: '/img/001a-back.jpg', front: '…', artwork: '…', fabric: '…' }
   ========================================================================= */
window.VG_CATALOG = {
  currency: 'USD',

  drop: {
    code: '001',
    name: 'Things That Should Not Exist',
    season: 'The Night Archive',
    launchDate: '2027-03-06',
    launchLabel: 'Saturday 6 March 2027',
    line: 'Three heavyweight pieces.'
  },

  products: [
    {
      slug: 'the-last-masquerade', code: 'VG-001-A', name: 'The Last Masquerade', role: 'Hero hoodie',
      art: 'masquerade', garment: 'hoodie', weight: '400 gsm', fit: 'Oversized',
      price: null, edition: 20, sold: null,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      line: 'A masked guardian, printed full back on a heavyweight washed black hoodie.',
      description: 'A fully concealed guardian under an eclipse, with a cowrie column, heavy raffia and red cloth. The face stays in shadow. The front carries the embroidered Eye.',
      inks: 'Ivory and red',
      front: { type: 'eye' }, redSeam: true,
      redMark: 'Blood-red seam down the centre back',
      construction: ['400 gsm heavyweight cotton fleece', 'Washed black', 'Full-back screen print', 'Embroidered phosphor-green Eye on the chest', 'Double-layer hood'],
      detail: [300, 170, 220, 220], closeup: [250, 120, 300, 375],
      images: null
    },
    {
      slug: 'vessel-of-venom', code: 'VG-001-B', name: 'Vessel of Venom', role: 'Tee',
      art: 'venom', garment: 'tee', weight: '280 gsm', fit: 'Oversized',
      price: null, edition: 25, sold: null,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      line: 'An engraved rib cage with a blood-red heart, printed full back.',
      description: 'A human rib cage whose outline reads as a cobra hood from a distance. The heart sits over your own. The specimen code is printed over the heart on the front.',
      inks: 'Ivory and red',
      front: { type: 'code', text: 'VG-001-B' },
      redMark: 'Blood-red loop tab at the left hem',
      construction: ['280 gsm heavyweight cotton jersey', 'Washed black', 'Oversized cut', 'Full-back screen print', 'Specimen code over the heart'],
      detail: [270, 250, 240, 240], closeup: [180, 120, 440, 550],
      images: null
    },
    {
      slug: 'specimen-001', code: 'VG-001-C', name: 'Specimen 001', role: 'Long sleeve',
      art: 'specimen', garment: 'longsleeve', weight: '240–280 gsm', fit: 'Oversized',
      price: null, edition: 25, sold: null,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      line: 'A catalogue plate of an unknown organism, printed full back.',
      description: 'Part seed pod, part deep-sea creature: eight root-like tendrils and one green slit eye, recorded on a museum plate. The right sleeve reads THINGS THAT SHOULD NOT EXIST.',
      inks: 'Ivory, green and red',
      front: { type: 'code', text: 'VG-001-C' }, sleeve: 'THINGS THAT SHOULD NOT EXIST',
      redMark: 'Blood-red loop tab at the left hem',
      construction: ['240–280 gsm cotton jersey', 'Washed black', 'Oversized cut, ribbed cuffs', 'Full-back screen print, four colours', 'Printed right sleeve'],
      detail: [300, 380, 220, 220], closeup: [130, 240, 540, 675],
      images: null
    }
  ],

  // Shown on every product page.
  everyPiece: [
    ['Specimen tag', 'A numbered specimen tag replaces the size label.'],
    ['Hang tag', 'Each hang tag is numbered by hand.'],
    ['Woven label', 'A woven label and a blood-red loop tab at the left hem.'],
    ['Nape mark', 'A small black-sun mark at the nape.']
  ]
};
