import { Link } from "react-router-dom";
import { useLocale } from "../data/locale";

interface ExploreFooterNavProps {
  active: "atlas" | "lab" | "now" | "guestbook";
}

/** Whisper-quiet cross-navigation connecting the four personal monograph chapters. */
export default function ExploreFooterNav({ active }: ExploreFooterNavProps) {
  const { zh, prefix } = useLocale();
  const items: { id: ExploreFooterNavProps["active"]; to: string; en: string; zh: string }[] = [
    { id: "atlas", to: "/atlas", en: "Atlas", zh: "地图集" },
    { id: "lab", to: "/lab", en: "Lab", zh: "实验室" },
    { id: "now", to: "/now", en: "Now", zh: "近况" },
    { id: "guestbook", to: "/guestbook", en: "Guestbook", zh: "留言簿" },
  ];

  return (
    <nav className="explore-subnav" aria-label={zh ? "探索章节" : "Explore chapters"}>
      {items.map((item) => (
        <Link
          key={item.id}
          to={`${prefix}${item.to}`}
          aria-current={active === item.id ? "page" : undefined}
        >
          {zh ? item.zh : item.en}
        </Link>
      ))}
    </nav>
  );
}
