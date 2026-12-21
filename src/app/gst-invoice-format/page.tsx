import ToolPageView, { toolMetadata } from "../free-invoice/ToolPageView";

export const metadata = toolMetadata("/gst-invoice-format");

export default function Page() {
  return <ToolPageView path="/gst-invoice-format" />;
}
