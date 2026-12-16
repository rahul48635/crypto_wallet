import type { Metadata } from "next";
import BlogPage from "@/views/BlogPage";

export const metadata: Metadata = { title: "Blogs | Spell Chain" };

export default function BlogsPage() {
  return <BlogPage />;
}
