// Fictional marketing illustrations. Each RSVP total belongs to one ceremony.
const wedding = {
  name: "Wedding",
  day: 15,
  venue: "Lakeview Mandap",
  time: "4:30 PM",
  people: 420,
};
const haldi = { name: "Haldi", day: 12, venue: "Courtyard Lawn", time: "10:30 AM", people: 124 };
const sangeet = { name: "Sangeet", day: 14, venue: "Durbar Hall", time: "7:00 PM", people: 285 };

export const ceremonies = [
  haldi,
  { name: "Mehndi", day: 13, venue: "Poolside Terrace", time: "3:00 PM", people: 156 },
  sangeet,
  wedding,
  { name: "Reception", day: 16, venue: "Palace Gardens", time: "7:00 PM", people: 380 },
];

export const mobileCeremonies = [haldi, sangeet, wedding];
export const invitationEvents = [haldi, wedding];

const attending = 162;
const pending = 40;
const declined = 18;
const invited = attending + pending + declined;

export const rsvp = {
  ceremony: wedding,
  attending,
  pending,
  declined,
  invited,
  percent: Math.round((attending / invited) * 100),
};

export const expenses = { total: "₹4,75,000", bride: "₹2,50,000", groom: "₹2,25,000" };

export const photos = [
  { src: "/images/marketing/couple.jpg", alt: "Aarav and Meera in a sunlit courtyard" },
  { src: "/images/marketing/haldi.jpg", alt: "A candid moment at the Haldi ceremony" },
  { src: "/images/marketing/courtyard.jpg", alt: "A candlelit courtyard reception" },
];
