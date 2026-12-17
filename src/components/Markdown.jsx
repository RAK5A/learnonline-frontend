import { useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import 'highlight.js/styles/github-dark.css'
import { mediaUrl } from '../lib/api'

/**
 * Lesson content written in Markdown, shown as a styled page.
 * - remark-gfm adds tables, checklists and ~~strikethrough~~
 * - rehype-highlight colors code blocks (```python ... ```)
 * - code blocks get a language label and a Copy button
 * - pictures uploaded in the admin (/media/...) load from the Django server
 */
export default function Markdown({ children }) {
  return (
    <div className="prose prose-slate max-w-none prose-headings:font-bold prose-a:text-blue-600 prose-code:rounded prose-code:bg-slate-100 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-rose-600 prose-code:before:content-none prose-code:after:content-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{ pre: CodeBlock, img: Picture, a: SmartLink }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}

function CodeBlock({ children }) {
  const preRef = useRef(null)
  const [copied, setCopied] = useState(false)
  // The <code> inside has a class like "language-python"
  const language = children?.props?.className?.match(/language-(\w+)/)?.[1]

  async function copy() {
    try {
      await navigator.clipboard.writeText(preRef.current.innerText.replace(/\n$/, ''))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false) // clipboard blocked: the student can still select the text
    }
  }

  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl bg-[#0d1117] shadow-lg ring-1 ring-slate-800">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{language ?? 'code'}</span>
        <button
          onClick={copy}
          className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition ${
            copied ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-200 hover:bg-white/20'
          }`}
        >
          {copied ? (
            <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>
          ) : (
            <svg className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" /></svg>
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre ref={preRef} className="overflow-x-auto p-4 text-sm leading-relaxed [&_code]:bg-transparent! [&_code]:p-0!">
        {children}
      </pre>
    </div>
  )
}

function Picture({ src, alt }) {
  // <span>s instead of <figure>: Markdown puts pictures inside a paragraph,
  // and a <figure> inside a <p> isn't valid HTML.
  return (
    <span className="my-6 block">
      <img src={mediaUrl(src)} alt={alt ?? ''} loading="lazy" className="mx-auto my-0! max-h-[28rem] rounded-xl shadow-md ring-1 ring-slate-200" />
      {alt && <span className="mt-2 block text-center text-sm text-slate-500">{alt}</span>}
    </span>
  )
}

function SmartLink({ href, children }) {
  // Links to other websites open in a new tab, so the lesson stays open
  const external = /^https?:\/\//.test(href ?? '')
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {children}
    </a>
  )
}
