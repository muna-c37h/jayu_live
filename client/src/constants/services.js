export const DEFAULT_SERVICES = [
  {
    id: 'voice_call',
    title: 'Voice Call',
    type: 'voice_call',
    durations: [
      { minutes: 5, price: 200, label: '5 Min' },
      { minutes: 10, price: 400, label: '10 Min', isPopular: true },
    ],
  },
  {
    id: 'chat',
    title: 'Sex Chat',
    type: 'chat',
    durations: [
      { minutes: 5, price: 250, label: '5 Min' },
      { minutes: 10, price: 400, label: '10 Min', isPopular: true },
    ],
  },
  {
    id: 'all_shows',
    title: 'All Show Available',
    type: 'shows',
    durations: [
      { id: 'fingering_show', label: 'Fingering Show', minutes: 5, price: 400 },
      { id: 'pussy_licking_show', label: 'Pussy Licking Show', minutes: 5, price: 600 },
      { id: 'cpl_show', label: 'CPL Show', minutes: 6, price: 700 },
      { id: 'boobs_licking_show', label: 'Boobs Licking Show', minutes: 5, price: 400 },
      { id: 'mistress_show', label: 'Mistress Show', minutes: 5, price: 450 },
      { id: 'sex_show', label: 'Sex Show', minutes: 5, price: 300 },
      { id: 'blowjob_show', label: 'Blowjob Show', minutes: 5, price: 600 },
      { id: 'cum_show', label: 'Cum Show', minutes: 5, price: 800, isPopular: true },
      { id: 'feets_licking_show', label: 'Feets Licking Show', minutes: 5, price: 400 },
      { id: 'roleplay_show', label: 'Roleplay Show', minutes: 6, price: 500 },
    ],
  },
];

export const isShowOrCustomLabel = (svc, tier) => {
  if (!tier?.label) return false;
  if (svc?.type === 'shows') return true;
  return !/^\d+\s*min(utes)?$/i.test(tier.label.trim());
};

export const buildBookingLink = (svc, tier) => {
  const params = new URLSearchParams({ service: svc.type || svc.id });
  if (tier?.minutes !== undefined) params.set('duration', String(tier.minutes));
  if (isShowOrCustomLabel(svc, tier)) params.set('show', tier.label);
  return `/book?${params.toString()}`;
};
