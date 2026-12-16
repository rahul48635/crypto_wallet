import type { Metadata } from "next";
import { blogs } from "@/constants";
import BlogPreview from "@/views/BlogPreview";

type Props = { params: Promise<{ blogId: string }> };

// Every blog post is known at build time, so each one is pre-rendered as a static page.
export function generateStaticParams() {
  return blogs.map((blog) => ({ blogId: String(blog.id) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { blogId } = await params;
  const blog = blogs.find((b) => b.id === Number(blogId));
  return { title: blog ? `${blog.title} | Spell Chain` : "Blog not found | Spell Chain" };
}

export default function BlogPostPage() {
  return <BlogPreview />;
}
