export const siteConfig = {
  name: "SangRental Admin",
  description:
    "Quản trị SangRental",
  version: "1.0.1",
  url: "https://dropx-admin-datadropx.vercel.app",
  author: {
    name: "DataDropX",
    url: "https://datadropx.net",
    email: "hello@datadropx.net",
  },
  developer: {
    name: "DataDropX",
    url: "https://datadropx.net",
  },
  distributor: {
    name: "ThemeWagon",
    url: "https://themewagon.com",
  },
} as const;

// Signed-in demo user shown in the header menu and profile pages
export const demoUser = {
  name: "John Doe",
  email: "john@example.com",
  role: "Admin",
} as const;
