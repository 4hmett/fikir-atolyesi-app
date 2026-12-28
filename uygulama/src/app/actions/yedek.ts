"use server";

import { revalidatePath } from "next/cache";
import { girisGerekli } from "@/lib/auth";
import { yedekAl } from "@/lib/yedek";

/** "Şimdi yedekle": bugünün yedeğini hemen alır (aynı gün varsa yeniler). */
export async function simdiYedekle(): Promise<void> {
  await girisGerekli();
  yedekAl();
  revalidatePath("/ayarlar");
}
