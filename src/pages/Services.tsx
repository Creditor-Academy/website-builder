import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createServicesPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Services = () => {
  return (
    <EditorDemoFrame path="/services">
      <WebsiteEditor initialPage={createServicesPage()} />
    </EditorDemoFrame>
  );
};

export default Services;
