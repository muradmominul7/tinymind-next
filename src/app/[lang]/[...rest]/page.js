import { notFound } from "next/navigation";

// Any deeper address under a language that no page matches (/bn/a/b/c) ends here, so the visitor gets the
// not-found page of the language, inside the normal header and footer.
export default function UnmatchedPath() {
  notFound();
}
