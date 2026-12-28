export type CourtCoord = {
  coordinates: [number, number]; // [longitude, latitude]
  label: string;
  city: string;
  category: "Supreme Court" | "High Court" | "Tribunal" | "National Portal";
};

export const COURT_COORDINATES: Record<string, CourtCoord> = {
  supreme_court_causelist: {
    coordinates: [77.24, 28.62],
    label: "Supreme Court of India",
    city: "New Delhi",
    category: "Supreme Court",
  },
  high_court_delhi: {
    coordinates: [77.45, 28.5],
    label: "Delhi High Court",
    city: "New Delhi",
    category: "High Court",
  },
  tribunal_nclt: {
    coordinates: [76.95, 28.68],
    label: "NCLT",
    city: "New Delhi",
    category: "Tribunal",
  },
  tribunal_nclat: {
    coordinates: [76.85, 28.48],
    label: "NCLAT",
    city: "New Delhi",
    category: "Tribunal",
  },
  tribunal_cat: {
    coordinates: [77.42, 28.78],
    label: "CAT",
    city: "New Delhi",
    category: "Tribunal",
  },
  njdg: {
    coordinates: [76.6, 28.75],
    label: "NJDG Portal",
    city: "National",
    category: "National Portal",
  },
  ecourts_services: {
    coordinates: [76.6, 28.42],
    label: "eCourts Services",
    city: "National",
    category: "National Portal",
  },
  high_court: {
    coordinates: [77.65, 28.62],
    label: "High Courts Index",
    city: "National",
    category: "National Portal",
  },
  tribunal_itat: {
    coordinates: [72.98, 19.07],
    label: "ITAT",
    city: "Mumbai",
    category: "Tribunal",
  },
  high_court_allahabad: {
    coordinates: [81.8463, 25.4358],
    label: "Allahabad High Court",
    city: "Prayagraj",
    category: "High Court",
  },
  high_court_andhra_pradesh: {
    coordinates: [80.5165, 16.5131],
    label: "Andhra Pradesh High Court",
    city: "Amaravati",
    category: "High Court",
  },
  high_court_bombay: {
    coordinates: [72.8311, 18.9298],
    label: "Bombay High Court",
    city: "Mumbai",
    category: "High Court",
  },
  high_court_calcutta: {
    coordinates: [88.3433, 22.5677],
    label: "Calcutta High Court",
    city: "Kolkata",
    category: "High Court",
  },
  high_court_chhattisgarh: {
    coordinates: [82.1391, 22.0797],
    label: "Chhattisgarh High Court",
    city: "Bilaspur",
    category: "High Court",
  },
  high_court_gauhati: {
    coordinates: [91.7458, 26.1886],
    label: "Gauhati High Court",
    city: "Guwahati",
    category: "High Court",
  },
  high_court_gujarat: {
    coordinates: [72.5236, 23.0762],
    label: "Gujarat High Court",
    city: "Ahmedabad",
    category: "High Court",
  },
  high_court_himachal_pradesh: {
    coordinates: [77.1734, 31.1048],
    label: "Himachal Pradesh High Court",
    city: "Shimla",
    category: "High Court",
  },
  high_court_jammu_kashmir_ladakh: {
    coordinates: [74.7973, 34.0837],
    label: "J&K and Ladakh High Court",
    city: "Srinagar / Jammu",
    category: "High Court",
  },
  high_court_jharkhand: {
    coordinates: [85.3096, 23.3441],
    label: "Jharkhand High Court",
    city: "Ranchi",
    category: "High Court",
  },
  high_court_karnataka: {
    coordinates: [77.5921, 12.9778],
    label: "Karnataka High Court",
    city: "Bengaluru",
    category: "High Court",
  },
  high_court_kerala: {
    coordinates: [76.2756, 9.9816],
    label: "Kerala High Court",
    city: "Ernakulam",
    category: "High Court",
  },
  high_court_madras: {
    coordinates: [80.2856, 13.0878],
    label: "Madras High Court",
    city: "Chennai",
    category: "High Court",
  },
  high_court_madhya_pradesh: {
    coordinates: [79.9339, 23.1686],
    label: "Madhya Pradesh High Court",
    city: "Jabalpur",
    category: "High Court",
  },
  high_court_manipur: {
    coordinates: [93.9368, 24.817],
    label: "Manipur High Court",
    city: "Imphal",
    category: "High Court",
  },
  high_court_meghalaya: {
    coordinates: [91.8933, 25.5788],
    label: "Meghalaya High Court",
    city: "Shillong",
    category: "High Court",
  },
  high_court_odisha: {
    coordinates: [85.8793, 20.4625],
    label: "Orissa High Court",
    city: "Cuttack",
    category: "High Court",
  },
  high_court_patna: {
    coordinates: [85.1376, 25.6093],
    label: "Patna High Court",
    city: "Patna",
    category: "High Court",
  },
  high_court_punjab_haryana: {
    coordinates: [76.8056, 30.7586],
    label: "Punjab & Haryana High Court",
    city: "Chandigarh",
    category: "High Court",
  },
  high_court_rajasthan: {
    coordinates: [73.0243, 26.2389],
    label: "Rajasthan High Court",
    city: "Jodhpur",
    category: "High Court",
  },
  high_court_sikkim: {
    coordinates: [88.6138, 27.3314],
    label: "Sikkim High Court",
    city: "Gangtok",
    category: "High Court",
  },
  high_court_telangana: {
    coordinates: [78.4682, 17.3679],
    label: "Telangana High Court",
    city: "Hyderabad",
    category: "High Court",
  },
  high_court_tripura: {
    coordinates: [91.2868, 23.8315],
    label: "Tripura High Court",
    city: "Agartala",
    category: "High Court",
  },
  high_court_uttarakhand: {
    coordinates: [79.4636, 29.3803],
    label: "Uttarakhand High Court",
    city: "Nainital",
    category: "High Court",
  },
};

export function formatSourceLabel(sourceName: string): string {
  const entry = COURT_COORDINATES[sourceName];
  if (entry) return entry.label;
  return sourceName
    .replace(/^high_court_/, "")
    .replace(/^tribunal_/, "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
