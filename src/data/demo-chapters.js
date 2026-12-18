/* Sample national chapter standings for the "Nationwide" rankings view.
   Made-up numbers so the layout can be reviewed. In production these come from
   Salesforce once Lifetime XP is stored on each Contact. The member's own chapter
   is replaced with real numbers when its roster is loaded (Beta Mu today). */
const DEMO_CHAPTERS = [
  { id: "c-alpha-beta", name: "Alpha Beta", members: 61, avgXp: 842, badgeRate: 0.74, trend: "up" },
  { id: "c-gamma-eta", name: "Gamma Eta", members: 38, avgXp: 788, badgeRate: 0.71, trend: "same" },
  { id: "c-delta-delta", name: "Delta Delta", members: 44, avgXp: 731, badgeRate: 0.66, trend: "up" },
  { id: "c-epsilon-psi", name: "Epsilon Psi", members: 29, avgXp: 690, badgeRate: 0.62, trend: "down" },
  { id: "c-zeta-omicron", name: "Zeta Omicron", members: 52, avgXp: 655, badgeRate: 0.6, trend: "up" },
  { id: "c-theta-kappa", name: "Theta Kappa", members: 47, avgXp: 604, badgeRate: 0.55, trend: "same" },
  { id: "c-iota-eta", name: "Iota Eta", members: 23, avgXp: 571, badgeRate: 0.52, trend: "up" },
  { id: "c-kappa-chi", name: "Kappa Chi", members: 66, avgXp: 533, badgeRate: 0.49, trend: "down" },
  { id: "c-lambda-tau", name: "Lambda Tau", members: 35, avgXp: 498, badgeRate: 0.45, trend: "same" },
  { id: "c-mu-sigma", name: "Mu Sigma", members: 41, avgXp: 452, badgeRate: 0.41, trend: "up" },
  { id: "c-nu-rho", name: "Nu Rho", members: 27, avgXp: 406, badgeRate: 0.37, trend: "down" },
  { id: "c-xi-phi", name: "Xi Phi", members: 54, avgXp: 371, badgeRate: 0.33, trend: "same" },
  { id: "c-pi-omega", name: "Pi Omega", members: 32, avgXp: 318, badgeRate: 0.28, trend: "down" },
  { id: "c-rho-upsilon", name: "Rho Upsilon", members: 19, avgXp: 264, badgeRate: 0.21, trend: "up" },
];
export default DEMO_CHAPTERS;
