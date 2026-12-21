import ToolPageView, { toolMetadata } from "../free-invoice/ToolPageView";

export const metadata = toolMetadata("/estimate-maker");

export default function Page() {
  return <ToolPageView path="/estimate-maker" />;
}
