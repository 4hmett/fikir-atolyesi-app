// Her test dosyası boş, geçici bir veri klasörüyle başlar; gerçek veritabanına asla dokunulmaz.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const klasor = fs.mkdtempSync(path.join(os.tmpdir(), "fikir-test-"));
process.env.VERI_KLASORU = klasor;
