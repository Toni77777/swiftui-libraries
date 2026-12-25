import { rawUrl } from "../shared/github.ts";

const LIST = { owner: "Toni77777", repo: "awesome-swiftui-libraries" };

/** The public list the site is generated from. */
export const LIST_URL = `https://github.com/${LIST.owner}/${LIST.repo}`;

export const README_URL = rawUrl(LIST, "README.md");
