const LINKEDIN_URL = "https://www.linkedin.com/in/shubham-joshi92/";
const PROFILE_URL = "https://shubham-joshi.com/";

const LINKS = [
  { title: "LinkedIn Profile", body: "Connect with me and follow my professional journey.", href: LINKEDIN_URL, cta: "View LinkedIn" },
  { title: "Public Profile", body: "My developer profile, projects and professional details.", href: PROFILE_URL, cta: "Visit website" },
  { title: "Contact Me", body: "Questions, feedback or collaboration? Send me a message on LinkedIn or through my website.", href: LINKEDIN_URL, cta: "Get in touch" },
];

export function DeveloperInfo() {
  return (
    <section id="developer" className="mx-auto max-w-6xl px-5 py-20">
      <h2 className="text-3xl font-semibold tracking-tight">Developer information</h2>
      <p className="mt-2 max-w-xl text-muted">MindBodyMeal is built by Shubham Joshi. Say hello!</p>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {LINKS.map((l) => (
          <div key={l.title} className="flex flex-col rounded-2xl border border-line bg-card p-6">
            <h3 className="font-semibold">{l.title}</h3>
            <p className="mt-2 flex-1 text-sm text-muted">{l.body}</p>
            <a href={l.href} target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-block self-start rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              {l.cta} <span className="sr-only">(opens in a new tab)</span>
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
