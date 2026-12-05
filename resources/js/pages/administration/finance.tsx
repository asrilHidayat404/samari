import { Head } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    MoreHorizontal,
    Plus,
    Receipt,
    Trash2,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { formatRupiah, initialTuitionBills } from '@/data/school-dummy-data';
import type { TuitionBill } from '@/data/school-dummy-data';

type BillForm = Omit<TuitionBill, 'id'>;

const emptyForm: BillForm = {
    kodeTagihan: '',
    nis: '',
    namaSiswa: '',
    kelas: 'X IPA 1',
    jenisPembayaran: 'SPP Bulanan',
    periode: 'Desember 2026',
    nominal: 450000,
    jatuhTempo: '2026-12-10',
    tanggalBayar: '-',
    metode: '-',
    status: 'Belum Lunas',
};

export default function KeuanganPage() {
    const [records, setRecords] = useState<TuitionBill[]>(initialTuitionBills);
    const [formOpen, setFormOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<TuitionBill | null>(null);
    const [form, setForm] = useState<BillForm>(emptyForm);

    const openCreate = () => {
        setForm({
            ...emptyForm,
            kodeTagihan: `INV-202612-00${records.length + 1}`,
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.namaSiswa.trim() || !form.nis.trim()) {
            toast.error('NIS dan nama siswa wajib diisi.');
            return;
        }
        setRecords((prev) => [{ ...form, id: `spp-${Date.now()}` }, ...prev]);
        toast.success(`Tagihan untuk ${form.namaSiswa} berhasil dibuat.`);
        setFormOpen(false);
    };

    const markPaid = (bill: TuitionBill) => {
        setRecords((prev) =>
            prev.map((row) =>
                row.id === bill.id
                    ? {
                          ...row,
                          status: 'Lunas',
                          tanggalBayar: '2026-11-30',
                          metode: row.metode === '-' ? 'Tunai' : row.metode,
                      }
                    : row,
            ),
        );
        toast.success(`Tagihan ${bill.kodeTagihan} ditandai Lunas.`);
    };

    const totalLunas = records
        .filter((b) => b.status === 'Lunas')
        .reduce((acc, b) => acc + b.nominal, 0);
    const totalTunggakan = records
        .filter((b) => b.status === 'Belum Lunas')
        .reduce((acc, b) => acc + b.nominal, 0);
    const menungguCount = records.filter(
        (b) => b.status === 'Menunggu Verifikasi',
    ).length;

    const columns: ColumnDef<TuitionBill>[] = [
        {
            accessorKey: 'kodeTagihan',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kode Tagihan" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs font-medium">
                    {row.original.kodeTagihan}
                </span>
            ),
        },
        {
            accessorKey: 'namaSiswa',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Siswa" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.namaSiswa}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.nis} • {row.original.kelas}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'jenisPembayaran',
            header: 'Jenis',
            cell: ({ row }) => (
                <div>
                    <p className="text-sm">{row.original.jenisPembayaran}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.periode}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'nominal',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nominal" />
            ),
            cell: ({ row }) => (
                <span className="font-medium">
                    {formatRupiah(row.original.nominal)}
                </span>
            ),
        },
        {
            accessorKey: 'metode',
            header: 'Metode',
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Lunas'
                            ? 'default'
                            : row.original.status === 'Belum Lunas'
                              ? 'destructive'
                              : 'secondary'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        {
            id: 'actions',
            enableHiding: false,
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aksi Keuangan</DropdownMenuLabel>
                            {item.status !== 'Lunas' && (
                                <DropdownMenuItem
                                    onClick={() => markPaid(item)}
                                >
                                    <CheckCircle2 className="size-4" />
                                    <span>Tandai Lunas</span>
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteTarget(item)}
                            >
                                <Trash2 className="size-4" />
                                <span>Hapus Tagihan</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    return (
        <>
            <Head title="Keuangan & SPP" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Keuangan & Pembayaran SPP"
                    description="Kelola tagihan SPP bulanan, biaya praktikum, dan verifikasi pembayaran siswa."
                    badge="Administrasi"
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            <span>Buat Tagihan</span>
                        </Button>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Total Terbayar
                            </CardDescription>
                            <Wallet className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">
                                {formatRupiah(totalLunas)}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Belum Lunas
                            </CardDescription>
                            <AlertCircle className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">
                                {formatRupiah(totalTunggakan)}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Menunggu Verifikasi
                            </CardDescription>
                            <Clock className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">
                                {menungguCount} Transaksi
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Total Tagihan
                            </CardDescription>
                            <Receipt className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">
                                {records.length} Invoice
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <DataTable
                    columns={columns}
                    data={records}
                    searchPlaceholder="Cari kode tagihan, nama siswa, NIS..."
                    filters={[
                        {
                            columnId: 'jenisPembayaran',
                            label: 'Jenis',
                            options: [
                                { label: 'SPP Bulanan', value: 'SPP Bulanan' },
                                {
                                    label: 'Uang Praktikum',
                                    value: 'Uang Praktikum',
                                },
                                { label: 'Seragam', value: 'Seragam' },
                                {
                                    label: 'Kegiatan OSIS',
                                    value: 'Kegiatan OSIS',
                                },
                            ],
                        },
                        {
                            columnId: 'status',
                            label: 'Status',
                            options: [
                                { label: 'Lunas', value: 'Lunas' },
                                { label: 'Belum Lunas', value: 'Belum Lunas' },
                                {
                                    label: 'Menunggu Verifikasi',
                                    value: 'Menunggu Verifikasi',
                                },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>Buat Tagihan Pembayaran</DialogTitle>
                            <DialogDescription>
                                Tambah tagihan SPP atau administrasi siswa
                                (simulasi dummy).
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="kodeTagihan">
                                        Kode Tagihan
                                    </Label>
                                    <Input
                                        id="kodeTagihan"
                                        value={form.kodeTagihan}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                kodeTagihan: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="nis">NIS Siswa</Label>
                                    <Input
                                        id="nis"
                                        value={form.nis}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                nis: e.target.value,
                                            })
                                        }
                                        placeholder="20261001"
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="namaSiswa">
                                        Nama Siswa
                                    </Label>
                                    <Input
                                        id="namaSiswa"
                                        value={form.namaSiswa}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                namaSiswa: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Jenis Pembayaran</Label>
                                    <Select
                                        value={form.jenisPembayaran}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                jenisPembayaran:
                                                    val as TuitionBill['jenisPembayaran'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="SPP Bulanan">
                                                SPP Bulanan
                                            </SelectItem>
                                            <SelectItem value="Uang Praktikum">
                                                Uang Praktikum
                                            </SelectItem>
                                            <SelectItem value="Seragam">
                                                Seragam
                                            </SelectItem>
                                            <SelectItem value="Kegiatan OSIS">
                                                Kegiatan OSIS
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="nominal">
                                        Nominal (Rp)
                                    </Label>
                                    <Input
                                        id="nominal"
                                        type="number"
                                        value={form.nominal}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                nominal:
                                                    Number(e.target.value) || 0,
                                            })
                                        }
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setFormOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit">Simpan Tagihan</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.kodeTagihan}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        setRecords((prev) =>
                            prev.filter((r) => r.id !== deleteTarget.id),
                        );
                        toast.success('Tagihan berhasil dihapus.');
                    }}
                />
            </div>
        </>
    );
}

KeuanganPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Administrasi', href: '/administrasi/keuangan' },
        { title: 'Keuangan & SPP', href: '/administrasi/keuangan' },
    ],
};
