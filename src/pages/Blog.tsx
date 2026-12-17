import { WebsiteEditor } from "@/components/editor/WebsiteEditor";
import { createBlogPage } from "@/lib/defaultPageData";
import EditorDemoFrame from "./EditorDemoFrame";

const Blog = () => {
  return (
    <EditorDemoFrame path="/blog">
      <WebsiteEditor initialPage={createBlogPage()} />
    </EditorDemoFrame>
  );
};

export default Blog;
