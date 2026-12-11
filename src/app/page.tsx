import LandingEntry from "../components/landing/LandingEntry";

// The public landing page. Signed-in users are sent on to their first page by AuthGuard.
export const metadata = {
  title: "BizBooks · GST-ready accounting for MSMEs",
  description:
    "GST invoices, quotes, purchases, inventory, banking, payroll with PF/ESI/PT, GST returns, e-invoice and e-way bill files in one place.",
};

export default function Home() {
  return <LandingEntry />;
}
