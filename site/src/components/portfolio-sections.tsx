import { NetworkBackdrop } from "./network-backdrop";
export { NetworkBackdrop } from "./network-backdrop";
import { ArrowUpRight, Mail } from "lucide-react";
import data from "@/content-data/portfolio.json";

export function SectionHeading({ label, title, description }: { label: string; title: string; description?: string }) {
  return <header className="portfolio-heading">
    <div className="section-rule"><span>{label}</span></div>
    <h2>{title}</h2>
    {description && <p>{description}</p>}
  </header>;
}

export function ContactSection() {
  return <section className="contact-section" id="contact" aria-labelledby="contact-title">
    <NetworkBackdrop />
    <span className="contact-label">Contact</span>
    <div className="contact-copy">
      <h2 id="contact-title">Get in touch</h2>
      <p>Working on an interesting question in biology, networks or AI? Let’s connect.</p>
      <a className="contact-email" href={`mailto:${data.profile.email}`}><Mail size={18} aria-hidden /><span>{data.profile.email}</span><ArrowUpRight size={18} aria-hidden /></a>
    </div>
  </section>;
}
