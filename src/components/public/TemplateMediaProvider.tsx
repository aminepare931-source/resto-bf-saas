import * as React from "react";
import { signedUrl } from "@/lib/storage";
import { POS_SUFFIX, setMediaOverrides } from "@/lib/template-media";

/**
 * Résout les médias personnalisés du restaurant (liens signés) avant d'afficher le template,
 * pour éviter de voir brièvement les photos de démonstration. Sans personnalisation : aucun délai.
 */
export function TemplateMediaProvider({
  media,
  children,
}: {
  media: Record<string, string> | null | undefined;
  children: React.ReactNode;
}) {
  const all = React.useMemo(
    () => Object.entries(media ?? {}).filter(([, v]) => typeof v === "string" && v),
    [media],
  );
  const entries = React.useMemo(() => all.filter(([k]) => !k.endsWith(POS_SUFFIX)), [all]);
  const pos = React.useMemo(() => {
    const o: Record<string, string> = {};
    all.forEach(([k, v]) => {
      if (k.endsWith(POS_SUFFIX)) o[k.slice(0, -POS_SUFFIX.length)] = v;
    });
    return o;
  }, [all]);
  const sig = all.map(([k, v]) => `${k}=${v}`).join("|");
  const [ready, setReady] = React.useState(entries.length === 0);

  if (entries.length === 0) setMediaOverrides({});

  React.useEffect(() => {
    if (entries.length === 0) {
      setMediaOverrides({});
      setReady(true);
      return;
    }
    let cancel = false;
    setReady(false);
    const timeout = window.setTimeout(() => {
      if (!cancel) setReady(true); // au pire, on affiche avec les images d'origine
    }, 3000);
    Promise.all(entries.map(async ([k, v]) => [k, await signedUrl(v)] as const)).then((pairs) => {
      if (cancel) return;
      const out: Record<string, string> = {};
      pairs.forEach(([k, u]) => {
        if (u) out[k] = u;
      });
      setMediaOverrides(out, pos);
      setReady(true);
    });
    return () => {
      cancel = true;
      window.clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  if (!ready) return <div style={{ minHeight: "100vh", background: "#0b0b0c" }} aria-busy />;
  return <>{children}</>;
}
