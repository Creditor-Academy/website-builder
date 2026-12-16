import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createStartPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Start = () => {
  return (
    <EditorDemoFrame path="/start">
      <WebsiteEditor initialPage={createStartPage()} />
    </EditorDemoFrame>
  );
};

export default Start;
