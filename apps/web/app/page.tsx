const workflowSteps = [
  ["1", "Upload mark registers", "Securely submit handwritten register images for processing."],
  ["2", "Review every mark", "Teachers correct and explicitly approve OCR output before it becomes official."],
  ["3", "Finalize the workbook", "Generate an editable school-approved Excel result and retain a secure history."],
];

export default function HomePage() {
  return (
    <>
      <header className="header">
        <Link className="brand" href="/">SR<span>AS</span></Link>
        <nav className="nav" aria-label="Primary navigation">
          <Link href="/login">Sign in</Link>
          <Link href="/status">System status</Link>
        </nav>
      </header>
      <main className="page">
        <section className="hero" aria-labelledby="page-title">
          <p className="status">School Result Automation System</p>
          <h1 id="page-title">Prepare accurate results while teachers stay in control.</h1>
          <p>
            SRAS turns reviewed mark-register data into school-approved, editable Excel workbooks.
            Every critical step requires human approval.
          </p>
          <Link className="button" href="/login">Sign in to continue</Link>
        </section>
        <section className="grid" aria-label="How SRAS works">
          {workflowSteps.map(([number, title, description]) => (
            <article className="card" key={number}>
              <p className="status">Step {number}</p>
              <h2>{title}</h2>
              <p>{description}</p>
            </article>
          ))}
        </section>
      </main>
    </>
  );
}
import Link from "next/link";
