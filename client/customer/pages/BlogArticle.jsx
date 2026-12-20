import { Link, useParams } from "react-router-dom";
import StoreHeader from "../src/components/StoreHeader.jsx";
import ProductRichText from "../src/lib/ProductRichText.jsx";
import { usePublishedBlog } from "../src/lib/publishedBlogs.js";
export default function BlogArticle() {
  const { slug } = useParams();
  const { post, loading, error, status, retry } = usePublishedBlog(slug);
  return <div className="min-h-screen bg-[#070d18] text-[#edf2fa] [font-family:Barlow,Arial,sans-serif] [&_*]:box-border">
    <StoreHeader />
    <article className="storefront-blog mx-auto w-[90%] max-w-[900px] py-10 sm:py-14">
      <Link to="/blogs" className="text-sm text-[#57dfd8]">&larr; All articles</Link>
      {loading ? <p role="status" className="mt-8">Loading article...</p> : error ? <div role="alert" className="my-8 rounded-xl border border-solid border-[#30495f] p-6"><h1>{status === 404 ? "Article not found" : "Unable to load article"}</h1><p className="text-[#a8bbce]">{status === 404 ? "This article is unavailable or has not been published." : error}</p>{status !== 404 && <button type="button" onClick={retry} className="rounded-lg border-0 bg-[#57dfd8] px-4 py-2 text-[#05232d]">Try again</button>}</div> : post && <>
        <title>{`${post.metaTitle || post.title} | Layla's Smoke Shop`}</title>
        <meta name="description" content={post.metaDescription || post.excerpt || ""} />
        <p className="mt-8 text-xs uppercase tracking-widest text-[#57dfd8]">{post.category}</p>
        <h1 className="my-4 font-['Barlow_Condensed',Arial,sans-serif] text-4xl font-bold leading-tight sm:text-5xl">{post.title}</h1>
        <div className="mb-7 flex flex-wrap gap-3 text-sm text-[#9bb3c9]">{post.author && <span>By {post.author}</span>}<time dateTime={post.date}>{post.date}</time><span>{post.minutes} min read</span></div>
        {post.image && <img src={post.image} alt={post.coverAlt || post.title} className="mb-8 max-h-[520px] w-full rounded-2xl object-cover" />}
        {post.excerpt && <p className="mb-8 text-lg leading-8 text-[#b7c9dc]">{post.excerpt}</p>}
        <div className="text-base leading-8 text-[#c1d0e2]"><ProductRichText value={post.content} empty="This article has no content yet." /></div>
        {post.tags?.length > 0 && <div className="mt-8 flex flex-wrap gap-2">{post.tags.map(tag => <span key={tag} className="rounded-full border border-solid border-[#30495f] px-3 py-1 text-xs text-[#9bb3c9]">{tag}</span>)}</div>}
      </>}
    </article>
  </div>;
}
