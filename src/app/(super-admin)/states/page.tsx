"use client"

import { useState, useEffect, useCallback } from "react"
import {
  statesApi,
  type State,
  type CreateStateDTO,
} from "@/lib/api/master-data/states.api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Landmark, Plus, Search, Loader2, AlertCircle } from "lucide-react"
import { toast } from "sonner"

const ITEMS_PER_PAGE = 20

export default function StatesPage() {
  const [states, setStates] = useState<State[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingState, setEditingState] = useState<State | null>(null)
  const [formData, setFormData] = useState<CreateStateDTO>({
    name: "",
    code: "",
    country: "India",
  })
  const [saving, setSaving] = useState(false)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingState, setDeletingState] = useState<State | null>(null)

  const fetchStates = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await statesApi.list({ search, page, limit: ITEMS_PER_PAGE })
      setStates(response.data.data.items)
      setTotal(response.data.data.total)
    } catch (err) {
      setError("Failed to load states")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    fetchStates()
  }, [fetchStates])

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE)

  const resetForm = () => {
    setFormData({ name: "", code: "", country: "India" })
    setEditingState(null)
  }

  const openCreateDialog = () => {
    resetForm()
    setDialogOpen(true)
  }

  const openEditDialog = (state: State) => {
    setEditingState(state)
    setFormData({
      name: state.name,
      code: state.code,
      country: state.country,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      if (editingState) {
        await statesApi.update(editingState.id, formData)
        toast.success("State updated successfully")
      } else {
        await statesApi.create(formData)
        toast.success("State created successfully")
      }
      setDialogOpen(false)
      resetForm()
      fetchStates()
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to save state"
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deletingState) return
    setSaving(true)
    try {
      await statesApi.archive(deletingState.id)
      toast.success("State archived successfully")
      setDeleteDialogOpen(false)
      setDeletingState(null)
      fetchStates()
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to archive state"
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (state: State) => {
    try {
      await statesApi.update(state.id, { isActive: !state.isActive })
      toast.success(state.isActive ? "State deactivated" : "State activated")
      fetchStates()
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Failed to update status"
      toast.error(message)
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">States</h1>
          <p className="text-sm text-gray-500 mt-1">Manage states before adding cities and branches</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          Add State
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search states..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <AlertCircle className="h-8 w-8 mb-2" />
              <p>{error}</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={fetchStates}>
                Retry
              </Button>
            </div>
          ) : states.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Landmark className="h-8 w-8 mb-2" />
              <p>No states found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 text-left text-sm font-medium text-gray-500">
                      <th className="pb-3 pr-4">Name</th>
                      <th className="pb-3 pr-4">Code</th>
                      <th className="pb-3 pr-4">Country</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {states.map((state) => (
                      <tr key={state.id} className="border-b border-gray-100 text-sm hover:bg-gray-50">
                        <td className="py-3 pr-4 font-medium text-gray-900">{state.name}</td>
                        <td className="py-3 pr-4 text-gray-600">{state.code}</td>
                        <td className="py-3 pr-4 text-gray-600">{state.country}</td>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(state)}
                            className="cursor-pointer"
                          >
                            <Badge variant={state.isActive ? "success" : "secondary"}>
                              {state.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm" onClick={() => openEditDialog(state)}>
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-700"
                              onClick={() => {
                                setDeletingState(state)
                                setDeleteDialogOpen(true)
                              }}
                            >
                              Archive
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4">
                  <p className="text-sm text-gray-500">
                    Showing {(page - 1) * ITEMS_PER_PAGE + 1}-
                    {Math.min(page * ITEMS_PER_PAGE, total)} of {total}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingState ? "Edit State" : "Add State"}</DialogTitle>
            <DialogDescription>
              {editingState
                ? "Update state details used when linking cities"
                : "Create a state — cities will pick from this list"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">State name</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Telangana"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Code</label>
              <Input
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="e.g., TS"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
              <Input
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                placeholder="e.g., India"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving || !formData.name || !formData.code}
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingState ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Archive State</DialogTitle>
            <DialogDescription>
              Archive {deletingState?.name}? Cities already linked keep their state name.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Archive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}