import { useEffect, useRef } from "react";
import type { AuthUser } from "@/lib/auth";

/** Monta l'app Armadio (modulo JavaScript) dentro React, dopo l'accesso. */
export default function ArmadioApp({ user }: { user: AuthUser }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancelled = false;
    import("./app.js").then(({ startArmadio }) => {
      if (!cancelled && ref.current) startArmadio(ref.current, user);
    });
    return () => {
      cancelled = true;
    };
  }, [user]);
  return <div ref={ref} className="armadio-root" />;
}
