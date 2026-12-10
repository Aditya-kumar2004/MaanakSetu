export const certificates = [
  {
    id: "MS-2026-000123",
    instrument: "Electronic Weighing Scale (Class III, 30 kg)",
    validFrom: "12 Jan 2026",
    validTo: "11 Jan 2027",
    office: "Legal Metrology Office, Pune",
    status: "valid",
  },
  {
    id: "MS-2024-004512",
    instrument: "Fuel Dispenser (Petrol, Nozzle 2)",
    validFrom: "03 Mar 2024",
    validTo: "02 Mar 2025",
    office: "Legal Metrology Office, Jaipur",
    status: "expired",
  },
  {
    id: "MS-2025-009001",
    instrument: "Weighbridge (60 tonne)",
    validFrom: "20 Jun 2025",
    validTo: "19 Jun 2026",
    office: "Legal Metrology Office, Lucknow",
    status: "revoked",
  },
];

export const downloads = [
  { title: "User manual for business owners", size: "2.4 MB", tag: "GUIDE", isNew: true },
  { title: "Instrument registration checklist", size: "380 KB", tag: "FORM" },
  { title: "Legal Metrology Act, 2009 (summary)", size: "1.1 MB", tag: "ACT/REG" },
  { title: "Fee schedule for verification 2026", size: "540 KB", tag: "SCHEME" },
  { title: "GATC report upload format", size: "210 KB", tag: "TEMPLATE" },
];

export const stats = [
  { label: "Applications processed", value: 48250 },
  { label: "Instruments registered", value: 126400 },
  { label: "Certificates issued", value: 39870 },
  { label: "Active inspectors", value: 1240 },
];

export const faqs = [
  {
    category: "Business & Traders",
    q: "Who needs to get instruments verified?",
    a: "Any business that uses weighing or measuring instruments for trade — shops, fuel stations, weighbridges, gold dealers and more — must get them verified periodically under the Legal Metrology Act.",
  },
  {
    category: "Inspections & GATC",
    q: "Do I still need a physical inspection?",
    a: "Yes. MaanakSetu digitises applications and records, but authorised Legal Metrology officers or approved test centres still inspect the instrument.",
  },
  {
    category: "Citizens & Verification",
    q: "How do I verify a certificate as a customer?",
    a: "Scan the QR code on the instrument or enter the certificate ID in the Verify a Certificate box on the home page.",
  },
  {
    category: "Business & Traders",
    q: "What documents do I need to register?",
    a: "Basic business details, address proof, and the GST or trade licence number if you have one. Instrument details are added after registration.",
  },
  {
    category: "Business & Traders",
    q: "Will I be reminded before my certificate expires?",
    a: "Yes. MaanakSetu sends reminders by SMS and email before the validity ends so you can apply for re-verification in time.",
  },
  {
    category: "Citizens & Verification",
    q: "Is my personal data shown in public verification?",
    a: "No. Public verification shows only the certificate ID, instrument type, validity, issuing office and status.",
  },
];
