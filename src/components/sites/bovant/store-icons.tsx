import icons from "./icons.json";
import { socials } from "./data";

type IconName = keyof typeof icons;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const icon = icons[name];
  return <svg className={`bv-icon ${className}`} viewBox={icon.viewBox} aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon.markup }} />;
}

export function SocialLinks() {
  return <div className="bv-socials">{socials.map(s =>
    <a key={s.name} href={s.href} aria-label={s.name}><Icon name={s.icon} /></a>
  )}</div>;
}

