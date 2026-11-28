import { useEditor } from "./use-editor.js";
import { Halaman } from "./Halaman.jsx";

export function Motion() {
  return <Halaman {...useEditor()} />;
}
