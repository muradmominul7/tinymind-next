import ErrorView from "@/components/ErrorView";

// notFound() inside a page of a language (/bn/product/999, /bn/ভুল-পেজ): shown inside the normal header and footer.
export default function NotFound() {
  return <ErrorView kind="notFound" />;
}
