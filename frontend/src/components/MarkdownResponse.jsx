import { parseInlineMarkdown, parseMarkdown } from "../services/markdown";

function InlineText({ text }) {
  return parseInlineMarkdown(text).map((token, index) =>
    token.type === "bold"
      ? <strong key={index}>{token.text}</strong>
      : <span key={index}>{token.text}</span>,
  );
}

export default function MarkdownResponse({ text }) {
  return parseMarkdown(text).map((block, index) => {
    if (block.type === "heading") {
      const level = Math.min(block.level + 2, 6);
      const Heading = `h${level}`;
      return <Heading key={index}><InlineText text={block.text} /></Heading>;
    }

    if (block.type === "list") {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List key={index}>
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}><InlineText text={item} /></li>
          ))}
        </List>
      );
    }

    if (block.type === "table") {
      return (
        <div className="markdown-table-scroll" key={index}>
          <table>
            <thead>
              <tr>
                {block.header.map((cell, cellIndex) => (
                  <th key={cellIndex}><InlineText text={cell} /></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}><InlineText text={cell} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    return <p key={index}><InlineText text={block.text} /></p>;
  });
}