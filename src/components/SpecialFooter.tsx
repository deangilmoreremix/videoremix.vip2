import React from "react";
import { ArrowUpRight, Mail, Video } from "lucide-react";
import { Link } from "react-router-dom";

// Apps from the wider VideoRemix / SmartCRM ecosystem, linked from the footer.
const ecosystemApps = [
  { name: "AI Personalized Content Hub", url: "https://ai-sales-email-writer-intelligence-pro.videoremix.vip" },
  { name: "FunnelCraft AI", url: "https://ai-funnelcraft.videoremix.vip" },
  { name: "AI Skills Monetizer", url: "https://daily-content-engine-ai.videoremix.vip" },
  { name: "AI Skills & Resume", url: "https://ai-skills.videoremix.vip" },
  { name: "Sales Page Builder", url: "https://ai-salespage.videoremix.vip" },
  { name: "Sales Assistant Pro", url: "https://ai-salesassistant.videoremix.vip" },
  { name: "AI Personalization Studio", url: "https://ai-personalizationstudio.videoremix.vip" },
  { name: "AI Personalizer", url: "https://ai-personalizer.videoremix.vip" },
  { name: "AI Video Transformer", url: "https://ai-video-transformer.videoremix.vip" },
  { name: "AI Screen Recorder", url: "https://ai-screenrecorder.videoremix.vip" },
  { name: "AI Signature", url: "https://ai-content-creator-pro.videoremix.vip" },
  { name: "AI Thumbnail Generator", url: "https://ai-thumbnail-generator.videoremix.vip" },
  { name: "Profile Gen", url: "https://ai-profilegen.videoremix.vip" },
  { name: "AI Video Editor", url: "https://ai-videoeditor.videoremix.vip" },
  { name: "AI Referral Maximizer Pro", url: "https://referrals.smartcrm.vip" },
  { name: "AI Sales Maximizer", url: "https://salesmax.smartcrm.vip" },
  { name: "ContentAI", url: "https://contentai.smartcrm.vip" },
  { name: "Product Research AI", url: "https://research.smartcrm.vip" },
];

// Only links that go somewhere. Add legal and company pages here once they exist.
const columns: { title: string; links: { name: string; to: string }[] }[] = [
  {
    title: "Product",
    links: [
      { name: "Apps", to: "/apps" },
      { name: "Dashboard", to: "/dashboard" },
      { name: "Mission Control", to: "/dashboard/mission-control" },
      { name: "Pricing", to: "/pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { name: "Courses", to: "/courses" },
      { name: "FAQ", to: "/faq" },
      { name: "Sign in", to: "/signin" },
      { name: "Sign up", to: "/signup" },
    ],
  },
];

const linkClass = "text-sm text-white/55 transition-colors hover:text-white";

const SpecialFooter: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-gray-900 text-white/60">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary-500/60 to-transparent"
      />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-4">
            <Link to="/" className="inline-flex items-center gap-2 text-white">
              <Video className="h-6 w-6 text-primary-500" aria-hidden="true" />
              <span className="text-xl font-bold">VideoRemix.vip</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed">
              SapienX AgentOS: open-source AI apps you run with your own OpenAI key, and an AI
              workforce that runs them for you.
            </p>
            <a
              href="mailto:hello@videoremix.vip"
              className="mt-5 inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"
            >
              <Mail className="h-4 w-4" aria-hidden="true" /> hello@videoremix.vip
            </a>
          </div>

          {/* Link columns */}
          {columns.map((column) => (
            <nav key={column.title} className="md:col-span-2" aria-label={column.title}>
              <h3 className="text-sm font-semibold text-white">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.name}>
                    <Link to={link.to} className={linkClass}>
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          {/* Ecosystem */}
          <nav className="md:col-span-4" aria-label="Ecosystem apps">
            <h3 className="text-sm font-semibold text-white">Ecosystem apps</h3>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {ecosystemApps.slice(0, 8).map((app) => (
                <li key={app.url}>
                  <a
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${linkClass} inline-flex items-center gap-1`}
                  >
                    {app.name}
                    <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/40 sm:flex-row">
          <p>&copy; {currentYear} VideoRemix.vip. All rights reserved.</p>
          <p>Apps run on your own OpenAI key. You are billed by OpenAI directly.</p>
        </div>
      </div>
    </footer>
  );
};

export default SpecialFooter;
