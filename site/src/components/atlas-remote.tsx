"use client";
import { memo, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Activity, FileText, RefreshCw } from "lucide-react";
import Image from "next/image";
import { createAtlasStore, type AtlasStore } from "@/lib/atlas-store";
import { fetchAtlasData, type AtlasRelease, type AtlasLoadProgress } from "@/lib/atlas-release";
import { AtlasContext } from "./atlas-context";
import { AtlasExplorer } from "./atlas-explorer";
import { Globe } from "./magicui/globe";
import { AuroraText } from "./magicui/aurora-text";
import { usePanelMotion } from "./motion-policy";
import { opensFullscreen, openingScript, subscribeOpening } from "@/lib/atlas-window";

import type { AtlasExperiment } from "@/lib/atlas-intelligence";

import type { DailyState } from "@/lib/atlas-daily";

const LoadingGlobe = memo(Globe);

export function AtlasRemote({ experiment }: { experiment?: AtlasExperiment } = {}) {
  const fullscreen = useSyncExternalStore(subscribeOpening, opensFullscreen, () => false);
  const [data, setData] = useState<{ store: AtlasStore; release: AtlasRelease; analysis: AtlasExperiment; loadMetrics?: () => void; loadEvidence?: () => void; failure?: "metrics" | "evidence" }>();
  const [daily, setDaily] = useState<DailyState>({ loading: true });
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<AtlasLoadProgress>({ phase: "release", loaded: 0, total: 0 });
  const panel = useRef<HTMLDivElement>(null);
  const motion = usePanelMotion(panel, true);
  useEffect(() => {
    const controller = new AbortController();
    let store: AtlasStore | undefined;
    const { signal } = controller;
    const analysisForRelease = (release: AtlasRelease) => experiment ??
      import("@/lib/atlas-intelligence").then(module => module.fetchAtlasIntelligence(release, signal))
        .catch(() => ({ error: "Analysis could not be verified. Reload to try again." }));
    fetchAtlasData(signal, value => { if (!signal.aborted) setProgress(value); }).then(async ({ snapshot, bundle, release, browser, scientificManifestSha256, fullCore }) => {
      const [presentation, analysis] = await Promise.all([
        import("@/lib/atlas-presentation").then(module => module.fetchAtlasPresentation(release, signal, fullCore ? "trends" : "all")),
        fullCore ? {} : analysisForRelease(release),
      ]);
      if (!signal.aborted) {
        store = createAtlasStore(snapshot, bundle, browser, presentation.sourceText, presentation.watch);
        if (!fullCore) setData({ store, release, analysis });
        else {
          let core: ReturnType<typeof fullCore> | undefined;
          let loadingEvidence = false;
          const research = () => core ??= fullCore().catch(error => { core = undefined; throw error; });
          const loadMetrics = () => {
            if (core || signal.aborted) return;
            void research().then(({ bundle, select }) => {
              if (signal.aborted || loadingEvidence) return;
              store = createAtlasStore(snapshot, bundle, { ...browser, select }, presentation.sourceText, presentation.watch);
              setData({ store, release, analysis, loadEvidence });
            }).catch(() => {
              if (!signal.aborted && !loadingEvidence) setData(value => value && { ...value, failure: "metrics" });
            });
          };
          const loadEvidence = () => {
            if (loadingEvidence || signal.aborted) return;
            loadingEvidence = true;
            setData(value => value && { ...value, failure: undefined });
            void Promise.all([
              research(),
              import("@/lib/atlas-presentation").then(module => module.fetchAtlasPresentation(release, signal, "evidence")),
              analysisForRelease(release),
            ]).then(([{ bundle, select }, evidence, analysis]) => {
              if (signal.aborted) return;
              store = createAtlasStore(snapshot, bundle, { ...browser, select }, evidence.sourceText, presentation.watch);
              setData({ store, release, analysis });
            }).catch(() => {
              loadingEvidence = false;
              if (!signal.aborted) setData(value => value && { ...value, failure: "evidence" });
            });
          };
          setData({ store, release, analysis, loadEvidence, loadMetrics });
        }
        void import("@/lib/atlas-daily").then(async module => { const daily = await module.fetchDaily(release, scientificManifestSha256, controller.signal); if (daily) module.validateDailyReferences(daily, bundle); return daily; }).then(data => {
          if (!controller.signal.aborted) setDaily(data ? { data } : { pending: { cycle: release.cycle } });
        }).catch(() => { if (!controller.signal.aborted) setDaily({ error: "Daily reports could not be verified. Reload to try again." }); });
      }
    }).catch(() => { if (!controller.signal.aborted) { controller.abort(); setError(true); } });
    return () => { controller.abort(); store?.details.dispose(); };
  }, [attempt, experiment]);
  if (data) {
    const analysis = data.analysis;
    const matches = analysis.data?.source_export_id === data.release.export_id && analysis.data?.input_identity.site_sha256 === data.release.assets["atlas-site.json"].sha256 && analysis.data?.input_identity.selector_sha256 === data.release.selector_sha256;
    const boundExperiment = { ...analysis, data: matches ? analysis.data : undefined,
      error: analysis.data && !matches ? "This analysis belongs to a different ATLAS release. Its results cannot be linked to these reports." : analysis.error };
    return <AtlasContext value={data.store}><AtlasExplorer release={data.release} experiment={boundExperiment} daily={daily} loadMetrics={data.loadMetrics} loadEvidence={data.loadEvidence} failure={data.failure} /></AtlasContext>;
  }
  const percent = progress.total ? Math.floor(progress.loaded / progress.total * 100) : 0;
  const phase = { release: "Checking the latest release…", download: "Downloading reports and map…", verify: "Checking downloaded data…", prepare: "Preparing reports and source evidence…" }[progress.phase];
  return <><div className="atlas-page atlas-loading" data-ready="false" data-fullscreen={fullscreen || undefined} suppressHydrationWarning>
    <div className="atlas-overview-column">
      <header className="atlas-heading">
        <div><p className="atlas-eyebrow"><Activity size={14} aria-hidden />Outbreak intelligence</p><h1><Image className="atlas-title-logo" src="/atlas-logo.svg" alt="" width={132} height={132} loading="eager" /><AuroraText colors={["var(--primary)", "#639b91", "var(--foreground)"]} speed={0.45}>ATLAS</AuroraText></h1></div>
        <p>Follow the reports.<br /><span>Explore the connections.</span></p>
      </header>
      <div ref={panel} className="atlas-observatory">
        <div className="atlas-globe-space"><div className="atlas-globe-frame globe-frame"><LoadingGlobe playing={motion.playing} visible={motion.visible} /></div></div>
      </div>
      <div className="atlas-loading-space" />
    </div>
    <div className="atlas-detail-column">
      <section className="atlas-workspace" aria-label="Loading ATLAS">
        {error ? <div className="atlas-load-status" role="alert"><span>Reports could not be loaded.</span><button onClick={() => { setError(false); setAttempt(n => n + 1); }}><RefreshCw size={14} aria-hidden />Try again</button></div>
          : <div className="atlas-panel-loading"><div className="atlas-panel-loading-content"><span className="atlas-panel-loading-mark" aria-hidden><FileText size={30} strokeWidth={1.5} /></span><strong>Loading reports</strong><span className="atlas-loading-phase" role="status">{phase}</span><div className="atlas-load-progress">
            <progress aria-label="Reports download" max={progress.total || 1} value={progress.total ? progress.loaded : undefined} />
            <div aria-hidden="true"><span>{progress.total ? `${(progress.loaded / 1e6).toFixed(1)} / ${(progress.total / 1e6).toFixed(1)} MB` : "Connecting"}</span><b>{progress.total ? `${percent}%` : "—"}</b></div>
          </div></div></div>}
      </section>
    </div>
  </div><script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: openingScript }} /></>;
}
