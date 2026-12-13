import type { JSX } from "react";
import { PagePlaceholder } from "../components/layout/PagePlaceholder";

export default function LivePage(): JSX.Element {
  return (
    <PagePlaceholder
      title="Live"
      description="Live matches, premieres and book clubs from your circles."
    />
  );
}
