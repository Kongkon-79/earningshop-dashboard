import WithdrawContainer, { type WithdrawSearchParams } from "./_components/withdraw-container";

export default function WithdrawPage({ searchParams }: { searchParams?: WithdrawSearchParams }) {
  return <WithdrawContainer searchParams={searchParams} />;
}
