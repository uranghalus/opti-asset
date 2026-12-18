        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="flex flex-col gap-5 xl:col-span-8">
                {/* SECTION 1 */}
                <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">1. Identitas &amp; Klasifikasi Aset</h2>
                        <span className="inline-flex h-[22px] items-center rounded-md bg-fc-primary-tint px-2 text-[11px] font-semibold text-fc-indigo-ink">FR-01.6 · FR-01.7</span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Kode Aset (Unik Otomatis)</Label>
                            <div className="flex h-[38px] items-center rounded-lg border border-fc-border bg-fc-canvas px-3 text-[14px] text-fc-ink-muted">
                                {previewCode || 'Pilih item & klasifikasi dulu'}
                            </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="item">Master Item <span className="text-fc-red-ink">*</span></Label>
                            <Select
                                value={form.data.item_id}
                                onValueChange={(value) => form.setData('item_id', value)}
                            >
                                <SelectTrigger id="item" className="h-[38px]">
                                    <SelectValue placeholder="Pilih Item" />
                                </SelectTrigger>
                                <SelectContent>
                                    <div className="px-2 pb-2">
                                        <div className="relative">
                                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fc-ink-muted" aria-hidden="true" />
                                            <Input
                                                value={itemSearch}
                                                onChange={(event) => setItemSearch(event.target.value)}
                                                placeholder="Cari kode atau nama item…"
                                                className="h-8 pl-8"
                                                aria-label="Cari item"
                                            />
                                        </div>
                                    </div>
                                    {itemOptions.length === 0 ? (
                                        <SelectItem value="__none__" disabled>
                                            {items.length === 0 ? 'Tidak ada item tersedia' : 'Tidak ada item yang cocok'}
                                        </SelectItem>
                                    ) : (
                                        itemOptions.map((item) => (
                                            <SelectItem key={item.id} value={item.id}>
                                                {item.code} — {item.name}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                            <FieldError message={form.errors.item_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Klasifikasi (Group / Category)</Label>
                            <div className="flex h-[38px] items-center rounded-lg border border-fc-border bg-fc-canvas px-3 text-[14px] text-fc-ink">
                                {selectedItem?.classification_label || 'Mengikuti master item'}
                            </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="brand">Merek / Tipe</Label>
                            <Input
                                id="brand"
                                className="h-[38px]"
                                value={form.data.brand}
                                onChange={(e) => form.setData('brand', e.target.value)}
                                placeholder="Merk / brand"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="serial">Nomor Seri (Serial Number)</Label>
                            <Input
                                id="serial"
                                className="h-[38px] font-mono"
                                value={form.data.serial_number}
                                onChange={(e) => form.setData('serial_number', e.target.value)}
                                placeholder="SN-XXXX"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="model">Model</Label>
                            <Input
                                id="model"
                                className="h-[38px]"
                                value={form.data.model}
                                onChange={(e) => form.setData('model', e.target.value)}
                                placeholder="Model / tipe"
                            />
                        </div>
                    </div>
                </section>

                {/* SECTION 2 */}
                <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">2. Tipe Aset &amp; Data Akuntansi (FR-13)</h2>
                            <p className="mt-1 text-[12px] leading-[18px] text-fc-ink-muted">Tipe ditentukan otomatis dari nilai perolehan vs ambang batas kapitalisasi.</p>
                        </div>
                        <span className="inline-flex h-[26px] items-center rounded-md bg-fc-sky-tint px-2.5 text-[13px] font-semibold text-fc-sky-deep">
                            {form.data.asset_type === 'fixed_asset' ? 'Aktiva Tetap' : 'Peralatan'}
                        </span>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="asset-type">Tipe Aset <span className="text-fc-red-ink">*</span></Label>
                            <Select
                                value={form.data.asset_type}
                                onValueChange={(value) => {
                                    form.setData('asset_type', value);
                                    if (value !== 'fixed_asset') {
                                        form.setData('acquisition_cost', '');
                                        form.setData('useful_life_years', '');
                                        form.setData('depreciation_method', 'none');
                                    }
                                }}
                            >
                                <SelectTrigger id="asset-type" className="h-[38px]">
                                    <SelectValue placeholder="Pilih tipe aset" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="fixed_asset">Aktiva Tetap</SelectItem>
                                    <SelectItem value="equipment">Peralatan</SelectItem>
                                </SelectContent>
                            </Select>
                            <FieldError message={form.errors.asset_type} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="purchase-date">Tanggal Perolehan</Label>
                            <DatePicker
                                value={form.data.purchase_date}
                                onChange={(value) => form.setData('purchase_date', value)}
                                placeholder="Pilih tanggal perolehan"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="purchase-price">Nilai Perolehan</Label>
                            <div className="relative">
                                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fc-ink-muted">Rp</span>
                                <Input
                                    id="purchase-price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="h-[38px] pl-10"
                                    value={form.data.purchase_price}
                                    onChange={(e) => form.setData('purchase_price', e.target.value)}
                                    placeholder="0"
                                />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="vendor">Vendor</Label>
                            <Input
                                id="vendor"
                                className="h-[38px]"
                                value={form.data.vendor_name}
                                onChange={(e) => form.setData('vendor_name', e.target.value)}
                                placeholder="Nama vendor / pemasok"
                            />
                        </div>
                    </div>

                    <div className="mt-4 rounded-lg border border-fc-border bg-white p-4">
                        <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-fc-ink">
                            <input
                                type="checkbox"
                                className="size-4 rounded border-fc-border"
                                checked={!!form.data.type_override_reason}
                                onChange={(e) =>
                                    form.setData('type_override_reason', e.target.checked ? ' ' : '')
                                }
                            />
                            Override Manual Tipe Aset (FR-13.9)
                        </label>
                        <p className="mt-1 text-[11px] font-semibold text-fc-ink-muted">Aktifkan hanya jika kebijakan internal memerlukan tipe berbeda dari ambang batas.</p>
                        {form.data.type_override_reason !== '' && (
                            <Textarea
                                className="mt-2 min-h-16 resize-none"
                                value={form.data.type_override_reason}
                                onChange={(e) => form.setData('type_override_reason', e.target.value)}
                                placeholder="Alasan override (wajib diisi jika dicentang)..."
                            />
                        )}
                    </div>

                    {showAccountingFields && (
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="acquisition-cost">Nilai Perolehan (Akuntansi)</Label>
                                <div className="relative">
                                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fc-ink-muted">Rp</span>
                                    <Input
                                        id="acquisition-cost"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        className="h-[38px] pl-10"
                                        value={form.data.acquisition_cost}
                                        onChange={(e) => form.setData('acquisition_cost', e.target.value)}
                                        placeholder="0"
                                    />
                                </div>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="useful-life">Masa Manfaat (Tahun)</Label>
                                <Input
                                    id="useful-life"
                                    type="number"
                                    min="0"
                                    className="h-[38px]"
                                    value={form.data.useful_life_years}
                                    onChange={(e) => form.setData('useful_life_years', e.target.value)}
                                    placeholder="Contoh: 5"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="depreciation-method">Metode Penyusutan</Label>
                                <Select
                                    value={form.data.depreciation_method}
                                    onValueChange={(value) => form.setData('depreciation_method', value)}
                                >
                                    <SelectTrigger id="depreciation-method" className="h-[38px]">
                                        <SelectValue placeholder="Pilih metode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="straight_line">Garis Lurus (Straight Line)</SelectItem>
                                        <SelectItem value="declining_balance">Saldo Menurun (Declining Balance)</SelectItem>
                                        <SelectItem value="none">Tidak Disusutkan</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label htmlFor="accumulated-depreciation">Akumulasi Penyusutan <span className="font-normal text-fc-ink-muted">(otomatis)</span></Label>
                                <div className="relative">
                                    <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-fc-ink-muted">Rp</span>
                                    <Input
                                        id="accumulated-depreciation"
                                        type="text"
                                        readOnly
                                        className="h-[38px] cursor-default bg-fc-track/50 pl-10 text-fc-ink-muted"
                                        value={form.data.accumulated_depreciation}
                                        placeholder="Otomatis"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </section>

                {/* SECTION 3 */}
                <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">3. Penempatan, PIC, Status &amp; Kondisi Fisik</h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="location">Lokasi Penempatan</Label>
                            <Select value={form.data.location_id} onValueChange={(value) => form.setData('location_id', value)}>
                                <SelectTrigger id="location" className="h-[38px]">
                                    <SelectValue placeholder="Pilih Lokasi" />
                                </SelectTrigger>
                                <SelectContent>
                                    {locations.length === 0 ? (
                                        <SelectItem value="__none__" disabled>Tidak ada lokasi tersedia</SelectItem>
                                    ) : (
                                        locations.map((location) => (
                                            <SelectItem key={location.id} value={location.id}>{location.name}</SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="department">Department</Label>
                            <Select value={form.data.department_id} onValueChange={(value) => form.setData('department_id', value)}>
                                <SelectTrigger id="department" className="h-[38px]">
                                    <SelectValue placeholder="Pilih Department" />
                                </SelectTrigger>
                                <SelectContent>
                                    {departments.length === 0 ? (
                                        <SelectItem value="__none__" disabled>Tidak ada department tersedia</SelectItem>
                                    ) : (
                                        departments.map((department) => (
                                            <SelectItem key={department.id_department} value={department.id_department}>{department.nama_department}</SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="pic">Penanggung Jawab (PIC)</Label>
                            <MultiSelect
                                value={form.data.pic}
                                onChange={(values) => form.setData('pic', values)}
                                options={employees.map((employee) => ({ value: employee.id_employee, label: employee.nama_employee }))}
                                placeholder="Pilih penanggung jawab"
                                searchPlaceholder="Cari karyawan..."
                                emptyText="Karyawan tidak ditemukan."
                            />
                            <FieldError message={form.errors.pic} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="status">Status Operasional (FR-09)</Label>
                            <Select value={form.data.status} onValueChange={(value) => form.setData('status', value)}>
                                <SelectTrigger id="status" className="h-[38px]">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    {ASSET_OPTIONS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="condition">Kondisi Fisik (FR-15)</Label>
                            <Select value={form.data.condition} onValueChange={(value) => form.setData('condition', value)}>
                                <SelectTrigger id="condition" className="h-[38px]">
                                    <SelectValue placeholder="Pilih kondisi" />
                                </SelectTrigger>
                                <SelectContent>
                                    {CONDITION_OPTIONS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="in-come-date">Tanggal Masuk</Label>
                            <DatePicker
                                value={form.data.in_come_date}
                                onChange={(value) => form.setData('in_come_date', value)}
                                placeholder="Pilih tanggal masuk"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="warranty-expire">Garansi Habis</Label>
                            <DatePicker
                                value={form.data.warranty_expire}
                                onChange={(value) => form.setData('warranty_expire', value)}
                                placeholder="Pilih tanggal garansi habis"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="garansi-exp">Garansi Vendor Habis</Label>
                            <DatePicker
                                value={form.data.garansi_exp}
                                onChange={(value) => form.setData('garansi_exp', value)}
                                placeholder="Pilih tanggal garansi vendor"
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="broken-date">Tanggal Rusak</Label>
                            <DatePicker
                                value={form.data.broken_date}
                                onChange={(value) => form.setData('broken_date', value)}
                                placeholder="Pilih tanggal rusak"
                            />
                        </div>
                    </div>
                </section>

                {/* SUPPORTING: Foto & Dokumen */}
                <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">Foto &amp; Dokumen Pendukung</h2>
                    <p className="mt-1 text-[12px] leading-[18px] text-fc-ink-muted">Unggah banyak foto dan dokumen pendukung. Foto dikompres otomatis hingga maksimal 1 MB.</p>
                    <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label className="flex items-center gap-1">Foto Aset <span className="text-xs font-normal text-fc-ink-muted">(bisa banyak)</span></Label>
                            <MediaUploader
                                type="photo"
                                value={form.data.photo_url}
                                onChange={(urls) => form.setData('photo_url', urls)}
                                onBusyChange={setPhotoBusy}
                            />
                            <FieldError message={form.errors.photo_url} />
                        </div>
                        <div className="space-y-2">
                            <Label className="flex items-center gap-1">Dokumen Pendukung <span className="text-xs font-normal text-fc-ink-muted">(bisa banyak)</span></Label>
                            <MediaUploader
                                type="document"
                                value={form.data.document_url}
                                onChange={(urls) => form.setData('document_url', urls)}
                                onBusyChange={setDocBusy}
                            />
                            <FieldError message={form.errors.document_url} />
                        </div>
                    </div>
                </section>

                {/* SUPPORTING: Referensi & Catatan */}
                <section className="rounded-[10px] border border-fc-border bg-fc-panel p-5 shadow-fc md:p-6">
                    <h2 className="font-jakarta text-[16px] leading-[22px] font-semibold text-fc-ink">Referensi Dokumen &amp; Catatan</h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="no-spb">No. SPB</Label>
                            <Input id="no-spb" className="h-[38px] font-mono" value={form.data.no_spb} onChange={(e) => form.setData('no_spb', e.target.value)} placeholder="SPB-XXXX" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="document-number">No. Dokumen</Label>
                            <Input id="document-number" className="h-[38px] font-mono" value={form.data.document_number} onChange={(e) => form.setData('document_number', e.target.value)} placeholder="DOC-XXXX" />
                        </div>
                    </div>
                    <div className="mt-4">
                        <Label htmlFor="notes">Catatan Tambahan</Label>
                        <Textarea
                            id="notes"
                            className="mt-1.5 min-h-20 resize-none"
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                            placeholder="Contoh: aset generasi ke-2, unit baru, garansi vendor..."
                        />
                        <FieldError message={form.errors.notes} />
                    </div>
                </section>
            </div>

            <aside className="flex flex-col gap-4 xl:col-span-4 xl:sticky xl:top-6">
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
            </aside>
        </form>
