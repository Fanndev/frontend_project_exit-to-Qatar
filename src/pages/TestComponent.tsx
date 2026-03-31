import { useState } from "react";
import { RichTextEditor } from "../components/RichText";

export const MyPage = () => {
  const [content, setContent] = useState("");

  const handleEditorChange = (name: string, value: string) => {
    setContent(value); // Menyimpan string HTML ke state
  };

  return (
    <div className="p-8">
      <h2 className="text-xl font-bold mb-4">Tulis Artikel</h2>

      {/* Memanggil Komponen Editor */}
      <RichTextEditor
        name="artikel"
        value={content}
        onChange={handleEditorChange}
        placeholder="Mulai mengetik di sini..."
      />

      <hr className="my-8" />

      <h2 className="text-xl font-bold mb-4">Hasil Preview:</h2>

      {/* Bagian untuk menampilkan hasil */}
      <div className="border p-4 rounded bg-gray-50">
        {/* CARA MENAMPILKAN ADA DI BAWAH */}
        <div className="prose" dangerouslySetInnerHTML={{ __html: content }} />
      </div>
    </div>
  );
};
