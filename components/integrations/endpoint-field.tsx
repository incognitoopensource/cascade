"use client";

import { useEffect, useState } from "react";
import { CopyField } from "@/components/ui/copy-field";

export function EndpointField({ path }: { path: string }) {
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  return <CopyField label="Webhook endpoint" value={`${origin}${path}`} />;
}
