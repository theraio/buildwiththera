export default function SetupHint() {
  return (
    <section
      aria-labelledby="github-setup-heading"
      className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6"
    >
      <h2
        id="github-setup-heading"
        className="text-base font-semibold text-foreground"
      >
        Connect GitHub
      </h2>
      <p className="text-sm text-muted-foreground">
        GitHub isn&apos;t set up on this server yet. Statistics come from a
        GitHub App with read-only access.
      </p>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm text-foreground">
        <li>
          Create a GitHub App with read-only Metadata, Contents, Pull requests
          and Issues permissions, and no webhooks.
        </li>
        <li>
          Install it on the account or organization that owns your clients&apos;
          repositories.
        </li>
        <li>
          Set <code>GITHUB_APP_ID</code> and <code>GITHUB_APP_PRIVATE_KEY</code>{" "}
          on the API and restart it.
        </li>
      </ol>
      <p className="text-sm text-muted-foreground">
        The full steps are in <code>docs/DEPLOY.md</code>.
      </p>
    </section>
  );
}
