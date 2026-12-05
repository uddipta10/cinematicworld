import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>That page isn&apos;t here</h1>
      <p><Link href="/">Back to your feed</Link></p>
    </>
  );
}
