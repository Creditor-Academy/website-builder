import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createCareersPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Careers = () => {
  return (
    <EditorDemoFrame path="/careers">
      <WebsiteEditor initialPage={createCareersPage()} />
    </EditorDemoFrame>
  );
};

export default Careers;
