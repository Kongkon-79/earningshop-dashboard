import type { ComponentProps } from "react";
import PackagesContainer from "./_components/packages-container";

export default function PackagesPage({ searchParams }: Pick<ComponentProps<typeof PackagesContainer>, "searchParams">) {
  return <PackagesContainer searchParams={searchParams} />;
}
