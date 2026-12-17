import type { Metadata } from "next";
import BlogPage from "@/views/BlogPage";

export const metadata: Metadata = { title: "Journal" };

export default function BlogsPage() {
  return <BlogPage />;
}
