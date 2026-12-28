import { revalidatePath } from "next/cache";

export function refreshCrm() {
  revalidatePath("/", "layout");
}
