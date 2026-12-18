const fs = require('fs');
const path = 'resources/js/components/assets/asset-form.tsx';
let t = fs.readFileSync(path, 'utf8');

const openTag = '            <aside className="flex flex-col gap-4 xl:col-span-4 xl:sticky xl:top-6">';
const idx = t.indexOf(openTag);
if (idx === -1) throw new Error('aside open not found');
const closeTag = '\n            </aside>';
const closeIdx = t.indexOf(closeTag, idx);
if (closeIdx === -1) throw new Error('aside close not found');

const newAside = `            <aside className="flex flex-col gap-4 xl:col-span-4 xl:sticky xl:top-6">
              <div className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">Pratinjau Label Barcode</h2>
                <div className="mt-4 rounded-lg border border-fc-border bg-white p-4">
                  <div className="text-[11px] font-semibold text-fc-ink-muted">PT Tata Optima Property</div>
                  {previewCode ? (
                    <div className="mt-3 flex flex-col items-center gap-2">
                      <div className="rounded-md border border-fc-border bg-white p-2">
                        <Barcode value={previewCode} />
                      </div>
                      <div className="text-center">
                        <div className="font-mono text-[13px] font-semibold text-fc-ink">{previewCode}</div>
                        <div className="text-[11px] font-semibold text-fc-ink-muted">{selectedItem?.name ?? 'Pilih item'}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 flex h-[120px] flex-col items-center justify-center gap-2 text-center text-[12px] text-fc-ink-muted">
                      <Package className="size-6" aria-hidden="true" />
                      Pilih item &amp; klasifikasi untuk melihat pratinjau label barcode.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc">
                <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">Simpan Perubahan</h2>
                <p className="mt-1 text-[12px] leading-[18px] text-fc-ink-muted">Seluruh penambahan dan perubahan data aset otomatis tercatat ke dalam Audit Trail.</p>
                <div className="mt-4 flex flex-col gap-2">
                  <Button type="submit" className="h-[34px] w-full gap-2 rounded-lg bg-fc-primary text-[13px] font-semibold text-white shadow-fc hover:bg-fc-primary-hover" disabled={form.processing || mediaBusy}>
                    {form.processing && <Spinner className="size-4" />}
                    {mediaBusy && !form.processing ? 'Mengunggah file...' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan Aset Baru'}
                  </Button>
                  <Button type="button" variant="outline" className="h-[36px] w-full rounded-lg text-[13px] font-semibold" onClick={() => history.back()}>Batal &amp; Kembali</Button>
                </div>
              </div>
            </aside>`;

t = t.slice(0, idx) + newAside + t.slice(closeIdx + closeTag.length);
fs.writeFileSync(path, t, 'utf8');
console.log('aside replaced, new length', t.length);
