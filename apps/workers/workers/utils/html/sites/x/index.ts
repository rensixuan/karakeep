import type { SiteAdapter } from "../types";
import { isXHostname } from "./url";

export const x: SiteAdapter = {
  id: "x",
  matches: isXHostname,

  metadata: async () => (await import("./fxtwitter")).xMetadataRules,

  provideContent: async (url) => {
    const { getXPostContent } = await import("./fxtwitter");
    return await getXPostContent(url);
  },
};
