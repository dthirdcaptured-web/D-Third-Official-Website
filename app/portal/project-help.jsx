export default function ProjectHelp() {
  return (
    <details className="portal-project-help">
      <summary>Supabase project availability</summary>
      <p>
        Supabase may pause a Free plan project after seven days of low database
        activity. If you receive a warning email, open the project in Supabase
        or review recent bookings in this portal to generate database activity.
        Paid plans are exempt from inactivity pauses.
      </p>
      <p>
        If Supabase confirms a pause, open your organization, select the studio
        project, and choose <strong>Resume project</strong> within one year of
        the pause. Once the project is active, return here and try again.
      </p>
      <p><a href="https://supabase.com/dashboard/organizations" target="_blank" rel="noreferrer">Open Supabase Dashboard</a>
        {" · "}<a href="https://supabase.com/docs/guides/platform/free-project-pausing" target="_blank" rel="noreferrer">Project pausing guide</a></p>
    </details>
  );
}
