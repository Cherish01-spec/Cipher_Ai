import math from "remark-math";
import katex from "rehype-katex";
import "katex/dist/katex.min.css";
import Markdown from "react-markdown";
export default function MathAnswer({ text, components, gfm, highlight }) {
  return (
    <Markdown
      components={components}
      remarkPlugins={[gfm, math]}
      rehypePlugins={[
        highlight,
        [katex, { trust: false, maxExpand: 500, maxSize: 12 }],
      ]}
      skipHtml
    >
      {text}
    </Markdown>
  );
}
