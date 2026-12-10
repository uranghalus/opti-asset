import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { fieldControl } from './figma-tokens';

/**
 * Dialog "Ajukan Mutasi" — memakai endpoint bulk transfer yang sudah ada
 * (`POST assets/bulk-transfer`), satu permohonan per aset.
 */
export function RequestTransferDialog({
    open,
    onOpenChange,
    selectedCount,
    locations,
    onSubmit,
    pending = false,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedCount: number;
    locations: Array<{ value: string; label: string }>;
    onSubmit: (payload: {
        assetIds: string[];
        toLocationId: string;
        notes: string;
    }) => void;
    pending?: boolean;
}) {
    const [toLocationId, setToLocationId] = useState('');
    const [notes, setNotes] = useState('');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Ajukan Mutasi</DialogTitle>
                    <DialogDescription>
                        {selectedCount} aset akan mengajukan permohonan mutasi
                        ke lokasi tujuan. Setiap aset membuat satu permohonan
                        yang menunggu persetujuan.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="transfer-location">Lokasi tujuan</Label>
                        <select
                            id="transfer-location"
                            value={toLocationId}
                            onChange={(e) => setToLocationId(e.target.value)}
                            className={fieldControl}
                        >
                            <option value="">Pilih lokasi</option>
                            {locations.map((loc) => (
                                <option key={loc.value} value={loc.value}>
                                    {loc.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="transfer-notes">Catatan</Label>
                        <Input
                            id="transfer-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Alasan mutasi (opsional)"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>
                        Batal
                    </Button>
                    <Button
                        disabled={!toLocationId || pending}
                        onClick={() =>
                            onSubmit({
                                assetIds: [],
                                toLocationId,
                                notes,
                            })
                        }
                    >
                        Ajukan Mutasi
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/**
 * Dialog "Tandai Opname" — membuat sesi stock opname baru dari aset terpilih
 * (`POST stock-opnames`).
 */
export function MarkOpnameDialog({
    open,
    onOpenChange,
    selectedCount,
    onSubmit,
    pending = false,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedCount: number;
    onSubmit: (payload: { title: string; notes: string }) => void;
    pending?: boolean;
}) {
    const [title, setTitle] = useState('');
    const [notes, setNotes] = useState('');

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Tandai Opname</DialogTitle>
                    <DialogDescription>
                        {selectedCount} aset dimasukkan ke sesi stock opname.
                        Unit bisa ditandai terverifikasi dari halaman opname.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="opname-title">Nama sesi</Label>
                        <Input
                            id="opname-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Contoh: Opname Gedung A — Desember 2026"
                        />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="opname-notes">Catatan</Label>
                        <Input
                            id="opname-notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Catatan sesi (opsional)"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="ghost" onClick={() => onOpenChange(false)}>
                        Batal
                    </Button>
                    <Button
                        disabled={title.trim().length < 3 || pending}
                        onClick={() => onSubmit({ title, notes })}
                    >
                        Buat Sesi Opname
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
