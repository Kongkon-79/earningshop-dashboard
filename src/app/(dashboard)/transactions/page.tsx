import TransactionsContainer from "./_components/transactions-container";

export default function TransactionsPage({ searchParams }: {
  searchParams?: { type?: string | string[]; userId?: string | string[]; page?: string | string[] };
}) {
  return <TransactionsContainer searchParams={searchParams} />;
}
