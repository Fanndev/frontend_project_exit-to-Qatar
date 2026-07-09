import React from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import "./RichText.css"; // We might need this for custom styles, or just use tailwind inline

export const RichTextEditor: React.FC<{
  name: string;
  value: string;
  onChange: (name: string, value: string) => void;
  placeholder?: string;
}> = ({ name, value, onChange, placeholder }) => {
  const modules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ["bold", "italic", "underline", "strike", "blockquote"],
      [{ list: "ordered" }, { list: "bullet" }],
      ["link", "image"],
      ["clean"],
    ],
  };

  const formats = [
    "header",
    "bold",
    "italic",
    "underline",
    "strike",
    "blockquote",
    "list",
    "bullet",
    "link",
    "image",
  ];

  return (
    <div className="w-full bg-white rounded-lg">
      <ReactQuill
        theme="snow"
        value={value || ""}
        onChange={(content) => onChange(name, content)}
        placeholder={placeholder || "Masukkan konten di sini..."}
        modules={modules}
        formats={formats}
        className="h-full min-h-[200px]"
      />
    </div>
  );
};
