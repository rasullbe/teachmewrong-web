import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';
import 'highlight.js/styles/github.css';
import { cn } from '@/lib/utils';

const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a ?? []), 'href', 'target', 'rel'],
    code: [...(defaultSchema.attributes?.code ?? []), ['className', /^language-[\w-]+$/]],
    span: [...(defaultSchema.attributes?.span ?? []), ['className', /^hljs-[\w-]+$/]],
    table: [...(defaultSchema.attributes?.table ?? []), 'align'],
    th: [...(defaultSchema.attributes?.th ?? []), 'align'],
    td: [...(defaultSchema.attributes?.td ?? []), 'align'],
  },
};

export function MarkdownContent({
  content,
  className,
  compact = false,
}: {
  content: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn('tmw-prose', compact && 'text-caption', className)}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          [rehypeSanitize, schema],
          [rehypeHighlight, { detect: false, ignoreMissing: true }],
        ]}
        components={{
          a: ({ node: _node, ...props }) => (
            <a {...props} target="_blank" rel="noopener noreferrer" className="font-bold text-navy underline underline-offset-2" />
          ),
          code: ({ node: _node, className: codeClassName, children, ...props }) => {
            const isBlock = Boolean(codeClassName) || String(children).includes('\n');
            if (!isBlock) {
              return (
                <code className="rounded bg-navy-soft px-1 py-0.5 font-mono text-[0.88em] font-medium text-navy" {...props}>
                  {children}
                </code>
              );
            }
            return <code className={cn('hljs', codeClassName)} {...props}>{children}</code>;
          },
          pre: ({ node: _node, children, ...props }) => (
            <pre className="tmw-code-block overflow-x-auto border-l-2 border-navy bg-navy-soft/60 p-4" {...props}>
              {children}
            </pre>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
