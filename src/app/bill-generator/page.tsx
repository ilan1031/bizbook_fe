import ToolPageView, { toolMetadata } from "../free-invoice/ToolPageView";

export const metadata = toolMetadata("/bill-generator");

export default function Page() {
  return <ToolPageView path="/bill-generator" />;
}
