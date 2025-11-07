import ClientTestPage from "./client-page";

export default async function TestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // ✅ server components may await
  return <ClientTestPage id={id} />;
}
