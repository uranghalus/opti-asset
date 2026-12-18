const fs = require('fs');
const path = 'resources/js/components/assets/asset-form.tsx';
let t = fs.readFileSync(path, 'utf8');
const aside = fs.readFileSync('.scratch/aside.txt', 'utf8').replace(/\r\n/g, '\n');
const before = t.length;

function mustReplace(from, to) {
  const parts = t.split(from);
  if (parts.length !== 2) throw new Error('EXPECTED 1 GOT ' + (parts.length - 1) + ' for ' + JSON.stringify(from.slice(0, 60)));
  t = parts.join(to);
}

// 1) import Barcode
mustReplace(
  "import { MediaUploader } from '@/components/assets/media-uploader';",
  "import { Barcode } from '@/components/assets/barcode';\nimport { MediaUploader } from '@/components/assets/media-uploader';"
);

// 2) form open + left column wrapper
mustReplace(
  '        <form onSubmit={handleSubmit} className="space-y-8">\n',
  '        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 xl:grid-cols-12">\n            <div className="flex flex-col gap-5 xl:col-span-8">\n'
);

// 3) wrap each of the 9 sections in a FigCraft card
const secFrom = '            <section className="space-y-5">\n';
const secTo = '            <section className="space-y-5 rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">\n';
const nsec = t.split(secFrom).length - 1;
if (nsec !== 9) throw new Error('expected 9 sections, got ' + nsec);
t = t.split(secFrom).join(secTo);

// 4) replace the old submit footer with: close left col, add aside, close grid
const oldFooter = `            <div className="flex flex-col-reverse gap-2 border-t border-fc-border pt-6 sm:flex-row sm:justify-end">
                <Button
                    type="button"
                    variant="outline"
                    className="h-10"
                    onClick={() => history.back()}
                >
                    Batal
                </Button>
                <Button
                    type="submit"
                    className="h-10 gap-2 font-semibold"
                    disabled={form.processing || mediaBusy}
                >
                    {form.processing && <Spinner className="size-4" />}
                    {mediaBusy && !form.processing
                        ? 'Mengunggah file...'
                        : mode === 'edit'
                          ? 'Simpan Perubahan'
                          : 'Tambah Aset'}
                </Button>
            </div>
        </form>`;
const newFooter = `            </div>

${aside}        </form>`;
mustReplace(oldFooter, newFooter);

fs.writeFileSync(path, t, 'utf8');
console.log('OK bytes', before, '->', t.length, 'sections wrapped:', nsec);
