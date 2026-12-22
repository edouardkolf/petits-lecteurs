// Lumière et sol propres à chaque monde (les images de décor sont fournies à part).
export const MONDES = {
  foret: {},
  mer: { ciel: ['#c9f4ff', '#d8b06a'], soleil: [-0.30, 1.0, 0.55], sol: '#4a3a1c', herbe: false, caustiques: true, lumiere: '#f4fbff', force: 2.5, contreJour: '#7fe0ff', ambiance: 0.85 },
  montagne: { ciel: ['#d5ecff', '#86b845'], contreJour: '#fff0cc' },
  nuages: { ciel: ['#d8e8ff', '#ffe9ee'], sol: '#5b6a9a', herbe: false, lumiere: '#ffeeda', force: 2.35, contreJour: '#ffd3c4', ambiance: 0.95, pelage: [[0.80, 0.78, 0.88], [0.86, 0.90, 1.0], [1.05, 1.02, 1.03]] },
};
