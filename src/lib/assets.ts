// Static site imagery (formerly Lovable CDN *.asset.json pointers), now served
// from /public/assets/site. Swap a file there to change an image.
const site = (file: string) => `/assets/site/${file}`;

export const ASSETS = {
  logo: site("sbm-logo.png"),
  hero01: site("hero-01.webp"),
  hero02: site("hero-02.webp"),
  hero03: site("hero-03.webp"),
  hero04: site("hero-04.webp"),
  hero05: site("hero-05.webp"),
  hero06: site("hero-06.webp"),
  inspoPurpleBubu: site("inspo-purple-teal-ankara-bubu.webp"),
  inspoPinkGreen: site("inspo-pink-green-ankara-gown.webp"),
  inspoLookbook: site("inspo-ankara-lookbook.webp"),
  inspoNavySenator: site("inspo-navy-striped-senator.webp"),
  inspoBlueKaftan: site("inspo-blue-striped-kaftan.webp"),
  inspoGreyAgbada: site("inspo-grey-agbada.webp"),
  inspoGreySenatorStreet: site("inspo-grey-senator-street.webp"),
  inspoCamelAgbadaSet: site("inspo-camel-agbada-set.webp"),
  inspoTanSenatorSeated: site("inspo-tan-senator-seated.webp"),
  inspoBurgundySenatorStudy: site("inspo-burgundy-senator-study.webp"),
  inspoBurgundySenatorCourtyard: site("inspo-burgundy-senator-courtyard.webp"),
  inspoTealGoldMermaid: site("inspo-teal-gold-mermaid.webp"),
  inspoBlueSwirlKaftan: site("inspo-blue-swirl-kaftan.webp"),
  inspoYellowLaceGown: site("inspo-yellow-lace-gown.webp"),
  asoPurpleTrio: site("aso-purple-family-trio.webp"),
  asoPurpleCandid: site("aso-purple-family-candid.webp"),
  asoPurpleCouple: site("aso-purple-couple.webp"),
  asoFloralDuo: site("aso-floral-duo.webp"),
  asoFloralTrio: site("aso-floral-trio.webp"),
  asoBrownMen: site("aso-brown-men-trio.webp"),
} as const;
