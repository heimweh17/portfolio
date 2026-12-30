import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import ExploreFooterNav from "../components/ExploreFooterNav";
import { useLocale } from "../data/locale";

export default function NowPage() {
  const { home, prefix, t } = useLocale();

  return (
    <div className="flow-canvas">
      <div className="flow-edge-relief" aria-hidden="true" />
      <article className="wrap detail-page now-page">
        <Link className="detail-back" to={home}>
          <ArrowLeft size={14} aria-hidden="true" /> {t("Home", "返回首页")}
        </Link>

        <header className="detail-head detail-head-wide">
          <div className="chapter-eyebrow">
            {t("Gainesville, Florida · Updated Dec 28, 2026", "佛罗里达州盖恩斯维尔 · 更新于 2026 年 12 月 28 日")}
          </div>
          <h1 tabIndex={-1}>{t("Now", "近况")}</h1>
        </header>

        <p className="now-opening">
          {t(
            "Winter break in Gainesville — finally taking a slow week to turn a résumé site into something a bit more personal, with two old computers humming quietly in the corner.",
            "趁着盖恩斯维尔的寒假慢下来了一点，把原本规规矩矩的简历站一点点改成更有生活味的个人地图集，墙角那两台旧电脑还在安静跑着。",
          )}
        </p>

        <dl className="now-ledger">
          <div>
            <dt className="mono-meta">{t("Working on", "当前研究")}</dt>
            <dd>
              {t("Evaluating AI-generated intersection boundaries at ", "在 ")}
              <Link className="now-inline-link" to={`${prefix}/experience/uf-geoplan-center`}>
                {t("UF GeoPlan Center", "UF GeoPlan 中心")}
              </Link>
              {t(
                ", and still chipping away at the crash-report review tools.",
                " 评估 AI 划出的路口边界，顺手继续打磨交通事故报告审核小工具。",
              )}
            </dd>
          </div>
          <div>
            <dt className="mono-meta">{t("Building", "最近在折腾")}</dt>
            <dd>
              {t("Tinkering with my ", "继续折腾 ")}
              <Link className="now-inline-link" to={`${prefix}/projects/home-lab-infrastructure`}>
                Home Lab
              </Link>
              {t(", keeping ", "，顺带维护 ")}
              <Link className="now-inline-link" to={`${prefix}/projects/saturday-lab`}>
                Saturday Lab
              </Link>
              {t(" and ", " 和 ")}
              <Link className="now-inline-link" to={`${prefix}/projects/geography-dashboard`}>
                Geography Dashboard
              </Link>
              {t(" running smoothly.", "，偶尔加点自己觉得好玩的小功能。")}
            </dd>
          </div>
          <div>
            <dt className="mono-meta">{t("Next chapter", "下一站")}</dt>
            <dd>
              {t(
                "Heading into a Remote GIS Software Development internship at CAI in June 2027 — staying right here in Gainesville.",
                "2027 年 6 月开始 CAI 的远程 GIS 软件开发实习，继续留在盖恩斯维尔办公。",
              )}
            </dd>
          </div>
          <div>
            <dt className="mono-meta">{t("Offline", "离开屏幕")}</dt>
            <dd>
              {t(
                "Playing badminton doubles and casual pickleball, catching college football games, editing OpenStreetMap on quiet evenings, and queuing up audiobooks for the next road trip.",
                "打羽毛球双打和匹克球、追大学橄榄球、晚上没事补补 OpenStreetMap 地图，顺便给下次自驾攒点有声书。",
              )}
            </dd>
          </div>
        </dl>

        <div className="now-links">
          <Link className="interlude-more-btn" to={`${prefix}/atlas`}>
            <span>{t("Atlas", "地图集")}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <Link className="interlude-more-btn" to={`${prefix}/lab`}>
            <span>{t("Lab", "实验室")}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
          <Link className="interlude-more-btn" to={`${prefix}/beyond-work`}>
            <span>{t("Beyond work", "工作之外")}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <ExploreFooterNav active="now" />
      </article>
    </div>
  );
}
