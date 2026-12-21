import ToolPageView, { toolMetadata } from "../free-invoice/ToolPageView";

export const metadata = toolMetadata("/quotation-maker");

export default function Page() {
  return <ToolPageView path="/quotation-maker" />;
}
