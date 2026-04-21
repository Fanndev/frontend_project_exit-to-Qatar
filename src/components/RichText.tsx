import React, { useEffect } from "react";

// Taruh di luar komponen MyForm, di atas-nya
export const RichTextEditor: React.FC<{
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  placeholder?: string;
}> = ({ name, value, onChange, placeholder }) => {
  const editorRef = React.useRef<HTMLDivElement>(null);

  // Sync initial value
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value]);

  const execFormat = (command: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false);
  };

  const handleInput = () => {
    onChange(name, editorRef.current?.innerHTML || "");
  };

  const toolbarButtons = [
    { command: "bold", label: <strong className="text-white">B</strong> },
    { command: "italic", label: <em className="text-white">I</em> },
    { command: "underline", label: <u>U</u> },
    { command: "insertUnorderedList", label: "• List" },
  ];

  return (
    <div className="border border-border rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex gap-1 p-1.5 border-b border-border bg-muted/40">
        {toolbarButtons.map((btn) => (
          <button
            key={btn.command}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault(); // Jaga fokus editor
              execFormat(btn.command);
            }}
            className="px-2.5 py-1 text-sm rounded hover:bg-accent transition-colors"
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Editor Area */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        data-placeholder={placeholder}
        className={`
          min-h-32 p-3 text-sm outline-none
          empty:before:content-[attr(data-placeholder)]
          empty:before:text-muted-foreground
          empty:before:pointer-events-none
        `}
      />
    </div>
  );
};
