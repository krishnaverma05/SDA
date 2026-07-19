export default function LoginPage() {
  return (
    <main className="page">
      <section className="card" style={{ maxWidth: "460px", margin: "3rem auto" }}>
        <p className="status">Secure access</p>
        <h1>Sign in</h1>
        <p>Authentication is the next implementation milestone. This screen is intentionally not connected yet.</p>
        <Link href="/">Return to home</Link>
      </section>
    </main>
  );
}
import Link from "next/link";
