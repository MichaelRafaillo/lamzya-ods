import ReactMarkdown from 'react-markdown'

const markdownComponents = {
  p: ({ children }) => <p className="mb-3 last:mb-0">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => (
    <ul className="mb-3 last:mb-0 list-disc space-y-1 pl-5">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 last:mb-0 list-decimal space-y-1 pl-5">{children}</ol>
  ),
  li: ({ children }) => <li className="leading-7">{children}</li>,
  h1: ({ children }) => (
    <h3 className="mb-2 mt-3 text-base font-semibold text-slate-900 dark:text-white first:mt-0">
      {children}
    </h3>
  ),
  h2: ({ children }) => (
    <h3 className="mb-2 mt-3 text-base font-semibold text-slate-900 dark:text-white first:mt-0">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="mb-2 mt-3 text-sm font-semibold text-slate-900 dark:text-white first:mt-0">
      {children}
    </h4>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-primary-500 underline underline-offset-2"
    >
      {children}
    </a>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className)
    if (isBlock) {
      return (
        <code className="block overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 text-[13px] font-mono text-slate-100 dark:bg-slate-950">
          {children}
        </code>
      )
    }

    return (
      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[13px] font-mono text-slate-800 dark:bg-slate-700 dark:text-slate-100">
        {children}
      </code>
    )
  },
  pre: ({ children }) => (
    <pre className="mb-3 last:mb-0 overflow-x-auto rounded-lg bg-slate-900 p-3 dark:bg-slate-950">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-3 last:mb-0 border-l-2 border-slate-300 pl-3 text-slate-600 dark:border-slate-600 dark:text-slate-300">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-slate-200 dark:border-slate-700" />,
}

export default function ChatMarkdown({ content }) {
  return (
    <div className="zyra-markdown text-[15px] leading-7 text-slate-800 dark:text-slate-100 break-words">
      <ReactMarkdown components={markdownComponents}>{content || ''}</ReactMarkdown>
    </div>
  )
}
