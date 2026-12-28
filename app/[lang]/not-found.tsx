import { getLang } from "@/lib/lang";
import { NotFoundView } from "../_components/NotFoundView";

/** Shown when a page calls notFound(); the 404s proxy.ts decides render NotFoundView directly (app/[lang]/[...path]). */
export default async function NotFound() {
  return <NotFoundView lang={await getLang()} />;
}
