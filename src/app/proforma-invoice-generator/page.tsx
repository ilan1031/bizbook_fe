import ToolPageView, { toolMetadata } from "../free-invoice/ToolPageView";

export const metadata = toolMetadata("/proforma-invoice-generator");

export default function Page() {
  return <ToolPageView path="/proforma-invoice-generator" />;
}
