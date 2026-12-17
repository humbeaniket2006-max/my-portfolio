// logo: { svg } uses the organisation's own mark (copied from its website),
// { src } points to a file in assets/images/logos/, and { mono } draws a lettered tile
// until an official logo file is added.
const HEXALOG = '<svg viewBox="0 0 20 23" aria-hidden="true"><path d="M0 5.75059L9.95928 11.5006V23.0006L0 17.2506V5.75059Z" fill="#834DFB"/><path d="M16.4328 7.7625L12.9471 5.75L9.95928 7.475L13.4448 9.48809L9.95928 11.5006L0 5.75059L3.48575 3.7375L6.9715 5.75L9.95928 4.025L6.47353 2.0125L9.95928 0L19.9186 5.75L16.4328 7.7625Z" fill="#8F91FF"/><path d="M9.95928 11.5006V23.0006L19.9183 17.2506L19.9186 5.75L16.4328 7.7625L13.4448 9.48809L9.95928 11.5006Z" fill="#4B2592"/></svg>';
const PINEOS = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 3 L25 15 H19 L26 24 H4 L11 15 H5 Z" fill="none" stroke="#C9B8FF" stroke-width="2" stroke-linejoin="round"/><path d="M15 24 V28" stroke="#C9B8FF" stroke-width="2" stroke-linecap="round"/></svg>';

export const experience = [
  { dates: 'Aug 2026 – Present', title: 'Product Marketing Intern', org: 'Hexalog', logo: { svg: HEXALOG, bg: '#f3efff' }, summary: 'AI-led 4PL cross-border logistics. CRM integration with Freshsales and Freshdesk, analytics, marketing automation, WhatsApp Business and Meta integrations, SEO, AEO and GEO audits, competitor ad research, and internal tools built with Python, FastAPI and MCP servers.' },
  { dates: 'Jun 2026 – Present', title: 'Co-Founder &amp; CTO', org: 'INHAUS Coffee', logo: { src: 'assets/images/logos/inhaus.webp', bg: '#fbf3ea' }, summary: 'Built the D2C coffee store from concept to launch and tuned it for conversion: Rs. 65K+ in monthly revenue.' },
  { dates: 'Apr 2026 – Jul 2026', title: 'Product Intern', org: 'PineOS.AI', logo: { svg: PINEOS, bg: '#14111f' }, summary: 'Built the CareCore MVP, helping secure a ₹10L client deal. Developed the AEO/GEO Sales Agent, cutting prospect research time from 4 hours to under 10 minutes.' },
  { dates: 'Apr 2024 – Aug 2024', title: 'District Fellow', org: 'FLAME University', logo: { mono: 'F', fg: '#1a7a3c', bg: '#eef3ee' }, summary: 'Field research across 50+ rural villages, qualitative data collection and reporting.', certificate: { label: 'View Certificate ↗', href: 'https://media.licdn.com/dms/image/v2/D4E2DAQGa2PbijtAiEg/profile-treasury-image-shrink_1920_1920/B4EZlDzxLyKsAc-/0/1757779270423?e=1774861200&v=beta&t=IqhJBDQn7FdodG_TKk6krJdbuaBsyix4KpCpAi1WMUw' } }
];

export const education = [
  { dates: '2025 – 2029', title: 'IIT Madras', logo: { mono: 'IITM', fg: '#7a1f1f', bg: '#f8ecec' }, summary: 'BS in Data Science &amp; Applications. Python, Statistics, ML Foundations.' },
  { dates: '2025 – 2028', title: 'Institute of Venture Building', logo: { mono: 'IVB', fg: '#d7b06e', bg: '#1b1a17' }, summary: 'UG in Entrepreneurship &amp; Software Dev. Product Development, Startup Strategy.' },
  { dates: '2018 – 2025', title: 'JNV Tuljapur', logo: { mono: 'JNV', fg: '#1d3f7a', bg: '#ebf0f8' }, summary: 'CBSE Class 6–12. Class X: 90% · Class XII: 80%.' }
];

export const leadership = [
  { dates: '2020–21, 2023–24', title: 'House Captain', summary: 'Led 40 students in inter-house competitions and activities.' },
  { dates: '2020 – 2022', title: 'NCC Team Leader', summary: 'Led 25 cadets in drills, parades, and structured training.' },
  { dates: '2023 – 2024', title: 'Gold Medal &mdash; HelpAge India', summary: 'Outstanding community service and sustained social impact.' }
];
