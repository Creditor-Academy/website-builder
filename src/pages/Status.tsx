import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createStatusPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Status = () => {
  return (
    <EditorDemoFrame path="/status">
      <WebsiteEditor initialPage={createStatusPage()} />
    </EditorDemoFrame>
  );
};

export default Status;
