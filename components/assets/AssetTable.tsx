"use client"

import { useState } from "react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatRupiah, formatDate } from "@/lib/utils"
import { Pencil, Trash2 } from "lucide-react"
import AssetForm from "./AssetForm"

const CATEGORY_LABELS: Record<string, string> = {
  TABUNGAN: "Tabungan", SAHAM: "Saham", REKSA_DANA: "Reksa Dana",
  DEPOSITO: "Deposito", CRYPTO: "Crypto", PROPERTI: "Properti", LAINNYA: "Lainnya",
}

interface Asset {
  id: string
  name: string
  category: string
  amount: number
  notes?: string | null
  updatedAt: string
}

interface Props {
  assets: Asset[]
  onRefresh: () => void
}

export default function AssetTable({ assets, onRefresh }: Props) {
  const [editTarget, setEditTarget] = useState<Asset | null>(null)

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus aset "${name}"?`)) return
    const res = await fetch(`/api/assets/${id}`, { method: "DELETE" })
    const json = await res.json()
    if (json.error) { alert(json.error); return }
    onRefresh()
  }

  return (
    <>
      <div className="rounded-md border border-border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
              <TableHead className="hidden sm:table-cell">Diperbarui</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  Belum ada aset. Tambah aset pertama kamu!
                </TableCell>
              </TableRow>
            ) : (
              assets.map((asset) => (
                <TableRow key={asset.id}>
                  <TableCell className="font-medium">{asset.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{CATEGORY_LABELS[asset.category] ?? asset.category}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">{formatRupiah(asset.amount)}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                    {formatDate(asset.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => setEditTarget(asset)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(asset.id, asset.name)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {editTarget && (
        <AssetForm
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={onRefresh}
          editData={editTarget}
        />
      )}
    </>
  )
}
