import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";

function CodeBlock({ language, value }) {
  async function copyCode() {
    try {
      await navigator.clipboard.writeText(value);
    } catch (err) {
      console.log(err);
    }
  }

  return (
    <div className="relative my-5 rounded-2xl overflow-hidden border border-zinc-700">

      <div className="flex justify-between items-center px-4 py-2 bg-zinc-900 border-b border-zinc-700">

        <span className="text-xs uppercase text-zinc-400">
          {language || "code"}
        </span>

        <button
          onClick={copyCode}
          className="text-xs px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 transition"
        >
          Copy
        </button>

      </div>

      <SyntaxHighlighter
        language={language}
        style={vscDarkPlus}
        customStyle={{
          margin: 0,
          borderRadius: 0,
          fontSize: "14px",
          padding: "18px",
        }}
      >
        {value}
      </SyntaxHighlighter>

    </div>
  );
}

export default CodeBlock;