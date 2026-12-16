import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createHelpPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Help = () => {
  return (
    <EditorDemoFrame path="/help">
      <WebsiteEditor initialPage={createHelpPage()} />
    </EditorDemoFrame>
  );
};

export default Help;
