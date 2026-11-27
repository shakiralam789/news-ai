export interface RoleOption {
  title: string;
  category: string;
}

export interface RoleCategoryGroup {
  category: string;
  icon: string;
  roles: string[];
}

export const PROFESSIONAL_ROLE_GROUPS: RoleCategoryGroup[] = [
  {
    category: 'Technology & Engineering',
    icon: '💻',
    roles: [
      'Software Engineer / Tech Lead',
      'Engineering Manager / CTO',
      'Product Manager',
      'Data Scientist / AI Engineer',
      'Cybersecurity & Network Engineer',
      'UI/UX & Product Designer',
      'DevOps & Cloud Architect',
      'IT Support & Systems Administrator',
    ],
  },
  {
    category: 'Banking, Finance & Accounting',
    icon: '🏦',
    roles: [
      'Commercial / Retail Banker',
      'Credit, Risk & Loan Officer',
      'Investment Analyst / Portfolio Manager',
      'Chartered Accountant (CA / ACCA / CMA)',
      'Tax & Audit Consultant',
      'Treasury & Foreign Exchange (FX) Specialist',
      'Fintech & Digital Payments Specialist',
    ],
  },
  {
    category: 'RMG, Manufacturing & Supply Chain',
    icon: '🧵',
    roles: [
      'Garments (RMG) Merchandiser',
      'Textile Sourcing & Production Manager',
      'Supply Chain & Logistics Specialist',
      'Factory Operations & Plant Manager',
      'Quality Assurance & Compliance Auditor',
      'Import / Export Operations Manager',
    ],
  },
  {
    category: 'Government, Civil Service & NGO',
    icon: '🏛️',
    roles: [
      'Civil Service (BCS) Officer / Bureaucrat',
      'Public Policy & Governance Researcher',
      'Development & NGO Program Specialist',
      'Urban Planner & Public Infrastructure',
      'Diplomat & Foreign Service Officer',
    ],
  },
  {
    category: 'Business, Trade & Entrepreneurship',
    icon: '🚀',
    roles: [
      'Startup Founder & Executive',
      'Small & Medium Business (SME) Owner',
      'Commercial Importer & Exporter',
      'E-commerce & Retail Merchant',
      'Sales & Business Development Lead',
    ],
  },
  {
    category: 'Healthcare & Life Sciences',
    icon: '🩺',
    roles: [
      'Physician / Medical Specialist',
      'Pharmaceutical Scientist / Regulatory',
      'Public Health Specialist / Epidemiologist',
      'Hospital & Healthcare Administrator',
    ],
  },
  {
    category: 'Corporate, Consulting & Legal',
    icon: '⚖️',
    roles: [
      'Corporate Lawyer & Legal Counsel',
      'Human Resources (HR) & Talent Lead',
      'Management Consultant / Strategist',
      'Marketing & Brand Communications Manager',
      'PR & Media Relations Specialist',
    ],
  },
  {
    category: 'Media, Journalism & Sports',
    icon: '📰',
    roles: [
      'Journalist / Senior News Editor',
      'Sports Analyst & Correspondent',
      'Financial & Political Columnist',
      'Independent Content Creator / Media Producer',
    ],
  },
  {
    category: 'Academia & Students',
    icon: '🎓',
    roles: [
      'University Professor / Researcher',
      'Educator / Academic Administrator',
      'University Student / Job Seeker',
    ],
  },
];

// Flat list for easy search and lookup
export const ALL_STANDARD_ROLES = PROFESSIONAL_ROLE_GROUPS.flatMap((g) => g.roles);
