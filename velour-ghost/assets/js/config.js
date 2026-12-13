/* =========================================================================
   VELOUR GHOST — SITE CONFIGURATION
   Everything that needs a real account or service lives here. If a value
   is null, the site says so plainly instead of pretending it worked.
   ========================================================================= */
window.VG_CONFIG = {
  locale: 'en-US',

  /* STORE — closed until launch (Saturday 6 March 2027).
     While `open` is false, product pages show "Notify me" and the bag is
     hidden. The brand bible plans the store on Shopify: at launch, either
     move this design into a Shopify theme, or set `open: true`, give every
     product a price in catalog.js, and point `checkoutEndpoint` at a server
     function that turns the bag into a Shopify or Stripe checkout and
     replies { "url": "<hosted checkout>" }. */
  store: {
    open: false,
    checkoutEndpoint: null
  },

  /* WAITLIST — NOT CONNECTED.
     Set `endpoint` to a URL that accepts a JSON POST:
       { email, phone, smsConsent, pieces: ['VG-001-A', …] }
     e.g. a small function in front of Shopify customers, Klaviyo or
     Postscript. Until then the form checks the input and tells the
     visitor that nothing was stored. */
  waitlist: {
    endpoint: null
  },

  instagram: { handle: '@vlrghost.co', url: 'https://www.instagram.com/vlrghost.co/' },
  contactEmail: null, // e.g. 'studio@yourdomain.com'

  shipping: {
    regions: ['United States'] // US first; more regions after US fulfilment works
  }
};
